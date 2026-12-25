import { NextResponse } from "next/server";
import { isValidBookId } from "@/lib/bookUtils";
export const runtime = "nodejs";
export const maxDuration = 30;
const ALLOWED_ROOT_DOMAINS = [
    "pglaf.org",
    "gutenberg.org",
    "gutendex.com",
    "archive.org",
];
const MAX_REDIRECTS = 5;
const MAX_EPUB_BYTES = 50 * 1024 * 1024; // 50 MB
const MIN_EPUB_BYTES = 256;
const FETCH_TIMEOUT_MS = 25_000;
// Bounded server-side LRU cache for recently opened EPUBs (instant re-opens)
const MAX_CACHED_EPUBS = 12;
const epubMemoryCache = new Map();
function getCachedEpub(key) {
    const existing = epubMemoryCache.get(key);
    if (!existing)
        return null;
    epubMemoryCache.delete(key);
    epubMemoryCache.set(key, existing);
    return existing;
}
function setCachedEpub(key, buf) {
    if (buf.byteLength > 8 * 1024 * 1024)
        return;
    if (epubMemoryCache.size >= MAX_CACHED_EPUBS) {
        const oldest = epubMemoryCache.keys().next().value;
        if (oldest)
            epubMemoryCache.delete(oldest);
    }
    epubMemoryCache.set(key, buf);
}
function parseAndValidateTrustedUrl(rawUrl) {
    try {
        const parsed = new URL(rawUrl);
        if (parsed.username || parsed.password) {
            return null;
        }
        if (parsed.protocol === "http:") {
            parsed.protocol = "https:";
        }
        else if (parsed.protocol !== "https:") {
            return null;
        }
        if (parsed.port && parsed.port !== "443") {
            return null;
        }
        const hostname = parsed.hostname.toLowerCase();
        const isAllowed = ALLOWED_ROOT_DOMAINS.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
        if (!isAllowed) {
            return null;
        }
        return parsed;
    }
    catch {
        return null;
    }
}
/**
 * Prioritize lightweight standard EPUBs (`pg{id}.epub`, ~500 KB) on official PGLAF mirrors
 * before heavier `-images.epub` editions (~20+ MB) so books open in <1s.
 */
function getFastCompactMirrors(bookId) {
    const raw = [
        `https://gutenberg.pglaf.org/cache/epub/${bookId}/pg${bookId}.epub`,
        `https://aleph.pglaf.org/cache/epub/${bookId}/pg${bookId}.epub`,
        `https://www.gutenberg.org/cache/epub/${bookId}/pg${bookId}.epub`,
        `https://aleph.gutenberg.org/cache/epub/${bookId}/pg${bookId}.epub`,
    ];
    return raw
        .map(parseAndValidateTrustedUrl)
        .filter((u) => u !== null);
}
function getFallbackMirrors(bookId) {
    const raw = [
        `https://gutenberg.pglaf.org/cache/epub/${bookId}/pg${bookId}-images.epub`,
        `https://aleph.pglaf.org/cache/epub/${bookId}/pg${bookId}-images.epub`,
        `https://www.gutenberg.org/cache/epub/${bookId}/pg${bookId}-images.epub`,
        `https://www.gutenberg.org/ebooks/${bookId}.epub3.images`,
    ];
    return raw
        .map(parseAndValidateTrustedUrl)
        .filter((u) => u !== null);
}
function isValidEpubZip(buffer) {
    if (buffer.byteLength < MIN_EPUB_BYTES || buffer.byteLength > MAX_EPUB_BYTES) {
        return false;
    }
    const view = new Uint8Array(buffer, 0, 4);
    return (view[0] === 0x50 &&
        view[1] === 0x4b &&
        view[2] === 0x03 &&
        view[3] === 0x04);
}
async function fetchTrustedEpub(initialUrl, signal) {
    let currentUrl = initialUrl;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
        const res = await fetch(currentUrl.href, {
            redirect: "manual",
            signal,
            headers: {
                "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
                Accept: "application/epub+zip, application/octet-stream, */*",
            },
        });
        if (res.status >= 300 && res.status < 400) {
            const location = res.headers.get("location");
            if (!location) {
                throw new Error("Redirect response missing Location header.");
            }
            const nextUrl = parseAndValidateTrustedUrl(new URL(location, currentUrl).href);
            if (!nextUrl) {
                throw new Error("Redirect target domain is not allowed.");
            }
            currentUrl = nextUrl;
            continue;
        }
        if (!res.ok) {
            throw new Error(`Upstream HTTP ${res.status}`);
        }
        const contentLengthHeader = res.headers.get("content-length");
        if (contentLengthHeader) {
            const declaredSize = Number.parseInt(contentLengthHeader, 10);
            if (Number.isFinite(declaredSize) && declaredSize > MAX_EPUB_BYTES) {
                throw new Error("EPUB exceeds maximum allowed file size.");
            }
        }
        if (!res.body) {
            throw new Error("Empty upstream response body.");
        }
        const reader = res.body.getReader();
        const chunks = [];
        let totalBytes = 0;
        while (true) {
            const { done, value } = await reader.read();
            if (done)
                break;
            if (!value)
                continue;
            totalBytes += value.byteLength;
            if (totalBytes > MAX_EPUB_BYTES) {
                await reader.cancel();
                throw new Error("EPUB exceeds maximum allowed file size.");
            }
            chunks.push(value);
        }
        const merged = new Uint8Array(totalBytes);
        let offset = 0;
        for (const chunk of chunks) {
            merged.set(chunk, offset);
            offset += chunk.byteLength;
        }
        const arrayBuffer = merged.buffer;
        if (!isValidEpubZip(arrayBuffer)) {
            throw new Error("Upstream file is not a valid EPUB archive.");
        }
        return arrayBuffer;
    }
    throw new Error("Too many redirects while fetching EPUB.");
}
async function raceUrls(urls, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const result = await Promise.any(urls.map((u) => fetchTrustedEpub(u, controller.signal)));
        controller.abort();
        return result;
    }
    finally {
        clearTimeout(timer);
    }
}
function buildEpubResponse(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const chunkSize = 64 * 1024;
    const stream = new ReadableStream({
        start(controller) {
            for (let offset = 0; offset < bytes.byteLength; offset += chunkSize) {
                controller.enqueue(bytes.subarray(offset, offset + chunkSize));
            }
            controller.close();
        },
    });
    return new NextResponse(stream, {
        status: 200,
        headers: {
            "Content-Type": "application/epub+zip",
            "Content-Length": arrayBuffer.byteLength.toString(),
            "Cache-Control": "public, max-age=86400, s-maxage=604800",
            "X-Content-Type-Options": "nosniff",
            "Cross-Origin-Resource-Policy": "same-origin",
            Vary: "Sec-Fetch-Site",
        },
    });
}
export async function GET(request) {
    const fetchSite = request.headers.get("sec-fetch-site");
    if (fetchSite &&
        fetchSite !== "same-origin" &&
        fetchSite !== "same-site" &&
        fetchSite !== "none") {
        return NextResponse.json({ error: "Cross-site requests to the EPUB proxy are forbidden." }, { status: 403, headers: { Vary: "Sec-Fetch-Site" } });
    }
    const bookIdParam = request.nextUrl.searchParams.get("bookId");
    const epubUrlParam = request.nextUrl.searchParams.get("url");
    let bookId = null;
    let explicitUrl = null;
    if (bookIdParam) {
        const parsedId = Number.parseInt(bookIdParam, 10);
        if (!isValidBookId(parsedId)) {
            return NextResponse.json({ error: "Invalid 'bookId' parameter." }, { status: 400 });
        }
        bookId = parsedId;
    }
    else if (epubUrlParam && epubUrlParam.length <= 2048) {
        const validatedUrl = parseAndValidateTrustedUrl(epubUrlParam);
        if (!validatedUrl) {
            return NextResponse.json({ error: "Untrusted or invalid target domain." }, { status: 400 });
        }
        explicitUrl = validatedUrl;
        const idMatch = validatedUrl.pathname.match(/\/(?:ebooks|cache\/epub)\/(\d+)/);
        if (idMatch?.[1]) {
            const parsedId = Number.parseInt(idMatch[1], 10);
            if (isValidBookId(parsedId))
                bookId = parsedId;
        }
    }
    else {
        return NextResponse.json({ error: "Missing 'bookId' or 'url' query parameter." }, { status: 400 });
    }
    const cacheKey = bookId ? `book:${bookId}` : `url:${explicitUrl.href}`;
    const cached = getCachedEpub(cacheKey);
    if (cached) {
        return buildEpubResponse(cached);
    }
    try {
        let arrayBuffer;
        if (bookId) {
            // Tier 1: Race fast compact EPUBs (~500 KB) on PGLAF + Gutenberg mirrors
            try {
                arrayBuffer = await raceUrls(getFastCompactMirrors(bookId), FETCH_TIMEOUT_MS);
            }
            catch {
                // Tier 2: Fall back to -images.epub editions or explicit URL
                const fallbacks = getFallbackMirrors(bookId);
                if (explicitUrl)
                    fallbacks.push(explicitUrl);
                arrayBuffer = await raceUrls(fallbacks, FETCH_TIMEOUT_MS);
            }
        }
        else {
            arrayBuffer = await raceUrls([explicitUrl], FETCH_TIMEOUT_MS);
        }
        setCachedEpub(cacheKey, arrayBuffer);
        return buildEpubResponse(arrayBuffer);
    }
    catch {
        return NextResponse.json({ error: "Failed to download EPUB file from trusted mirrors." }, { status: 502 });
    }
}
