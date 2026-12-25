import { NextResponse } from "next/server";
import { isValidBookId, isValidIaIdentifier } from "@/lib/bookUtils";
import {
  checkRateLimit,
  rateLimitExceededResponse,
} from "@/lib/server/rateLimit";

export const runtime = "nodejs";
export const maxDuration = 60;

const ALLOWED_ROOT_DOMAINS = [
  "gutenberg.org",
  "nabasny.com",
  "pglaf.org",
  "gutendex.com",
  "archive.org",
];

const MAX_REDIRECTS = 6;
const MAX_EPUB_BYTES = 50 * 1024 * 1024; // 50 MB hard ceiling
const MAX_CACHEABLE_BYTES = 10 * 1024 * 1024; // 10 MB per LRU entry
const MIN_EPUB_BYTES = 256;
const CONNECT_TIMEOUT_MS = 18_000;

// Bounded server-side LRU cache for recently opened EPUBs (<2ms repeat opens)
const MAX_CACHED_EPUBS = 16;
const epubMemoryCache = new Map();

function getCachedEpub(key) {
  const existing = epubMemoryCache.get(key);
  if (!existing) return null;
  epubMemoryCache.delete(key);
  epubMemoryCache.set(key, existing);
  return existing;
}

function setCachedEpub(key, buf) {
  if (buf.byteLength < MIN_EPUB_BYTES || buf.byteLength > MAX_CACHEABLE_BYTES) {
    return;
  }
  if (epubMemoryCache.size >= MAX_CACHED_EPUBS) {
    const oldest = epubMemoryCache.keys().next().value;
    if (oldest) epubMemoryCache.delete(oldest);
  }
  epubMemoryCache.set(key, buf);
}

function isIpLiteral(hostname) {
  return (
    /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname) ||
    hostname.includes(":") ||
    hostname === "localhost"
  );
}

function parseAndValidateTrustedUrl(rawUrl, { requireEpubPath = false } = {}) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.username || parsed.password) return null;

    if (parsed.protocol === "http:") {
      parsed.protocol = "https:";
    } else if (parsed.protocol !== "https:") {
      return null;
    }

    if (parsed.port && parsed.port !== "443") return null;

    const hostname = parsed.hostname.toLowerCase();
    if (
      !hostname ||
      hostname.endsWith(".") ||
      isIpLiteral(hostname) ||
      /[^\x20-\x7e]/.test(hostname)
    ) {
      return null;
    }

    const isAllowed = ALLOWED_ROOT_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    );
    if (!isAllowed) return null;

    if (requireEpubPath) {
      const pathLower = parsed.pathname.toLowerCase();
      const looksLikeEpub =
        pathLower.endsWith(".epub") ||
        pathLower.endsWith(".epub3") ||
        pathLower.endsWith(".epub.images") ||
        pathLower.endsWith(".epub3.images") ||
        pathLower.endsWith(".epub.noimages") ||
        /^\/(?:ebooks|cache\/epub)\/\d+/.test(pathLower);
      if (!looksLikeEpub) return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

/**
 * Race the fastest verified mirrors for compact Gutenberg EPUBs (`pg{id}.epub`, ~500 KB).
 * www.gutenberg.org responds in ~0.25s when healthy; nabasny & pglaf provide instant failover.
 */
function getFastCompactMirrors(bookId) {
  const raw = [
    `https://www.gutenberg.org/cache/epub/${bookId}/pg${bookId}.epub`,
    `https://gutenberg.nabasny.com/cache/epub/${bookId}/pg${bookId}.epub`,
    `https://gutenberg.pglaf.org/cache/epub/${bookId}/pg${bookId}.epub`,
  ];
  return raw.map(parseAndValidateTrustedUrl).filter(Boolean);
}

function getFallbackMirrors(bookId) {
  const raw = [
    `https://www.gutenberg.org/cache/epub/${bookId}/pg${bookId}-images.epub`,
    `https://gutenberg.pglaf.org/cache/epub/${bookId}/pg${bookId}-images.epub`,
    `https://www.gutenberg.org/ebooks/${bookId}.epub3.images`,
  ];
  return raw.map(parseAndValidateTrustedUrl).filter(Boolean);
}

function hasZipMagicBytes(chunks) {
  const header = new Uint8Array(4);
  let filled = 0;
  for (const chunk of chunks) {
    for (let i = 0; i < chunk.byteLength && filled < 4; i++) {
      header[filled++] = chunk[i];
    }
    if (filled >= 4) break;
  }
  if (filled < 4) return false;
  return (
    header[0] === 0x50 &&
    header[1] === 0x4b &&
    header[2] === 0x03 &&
    header[3] === 0x04
  );
}

/**
 * Opens an upstream EPUB stream, manually validates every redirect hop against
 * the HTTPS allowlist, and verifies the first 4 bytes are ZIP magic bytes (`PK\x03\x04`)
 * before handing the live stream back for immediate pass-through streaming.
 */
async function openTrustedEpubStream(initialUrl, controller) {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetch(currentUrl.href, {
      redirect: "manual",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "application/epub+zip, application/octet-stream, */*",
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) throw new Error("Redirect missing Location.");
      const nextUrl = parseAndValidateTrustedUrl(
        new URL(location, currentUrl).href
      );
      if (!nextUrl) throw new Error("Redirect domain not allowed.");
      currentUrl = nextUrl;
      continue;
    }

    if (!res.ok) {
      throw new Error(`Upstream HTTP ${res.status}`);
    }

    let declaredSize = null;
    const contentLengthHeader = res.headers.get("content-length");
    if (contentLengthHeader) {
      const parsed = Number.parseInt(contentLengthHeader, 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        if (parsed > MAX_EPUB_BYTES) {
          throw new Error("EPUB exceeds maximum allowed file size.");
        }
        declaredSize = parsed;
      }
    }

    if (!res.body) throw new Error("Empty upstream response body.");

    const reader = res.body.getReader();
    const initialChunks = [];
    let initialBytes = 0;

    // Peek just enough bytes (>= 4) to verify ZIP/EPUB magic header before streaming
    while (initialBytes < 4) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      initialChunks.push(value);
      initialBytes += value.byteLength;
      if (initialBytes > MAX_EPUB_BYTES) {
        await reader.cancel();
        throw new Error("EPUB exceeds maximum allowed file size.");
      }
    }

    if (!hasZipMagicBytes(initialChunks)) {
      await reader.cancel().catch(() => {});
      throw new Error("Upstream file is not a valid EPUB archive.");
    }

    return {
      reader,
      initialChunks,
      initialBytes,
      declaredSize,
      controller,
    };
  }

  throw new Error("Too many redirects while fetching EPUB.");
}

/**
 * Races multiple mirrors; the first mirror to deliver valid headers + ZIP magic bytes
 * wins immediately, while all losing mirror connections are aborted to save bandwidth.
 */
async function raceEpubStreams(urls, connectTimeoutMs) {
  const controllers = urls.map(() => new AbortController());
  const timer = setTimeout(() => {
    for (const c of controllers) c.abort();
  }, connectTimeoutMs);

  let winnerIndex = -1;

  try {
    const winner = await Promise.any(
      urls.map(async (u, idx) => {
        const opened = await openTrustedEpubStream(u, controllers[idx]);
        if (winnerIndex === -1) {
          winnerIndex = idx;
          return { opened, idx };
        }
        // Another mirror already won: close this runner-up cleanly
        await opened.reader.cancel().catch(() => {});
        controllers[idx].abort();
        throw new Error("Superseded by faster mirror.");
      })
    );

    clearTimeout(timer);
    // Abort every losing mirror without touching the winning stream
    controllers.forEach((c, idx) => {
      if (idx !== winner.idx) c.abort();
    });

    return winner.opened;
  } catch (err) {
    clearTimeout(timer);
    for (const c of controllers) c.abort();
    throw err;
  }
}

async function resolveInternetArchiveEpubUrl(iaId, signal) {
  const metaRes = await fetch(
    `https://archive.org/metadata/${encodeURIComponent(iaId)}/files`,
    {
      signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "Mozilla/5.0 (compatible; Libriya/1.0)",
      },
    }
  );
  if (!metaRes.ok) {
    throw new Error(`Archive files metadata HTTP ${metaRes.status}`);
  }
  const data = await metaRes.json();
  const files = Array.isArray(data?.result) ? data.result : [];
  const epubFile = files.find(
    (f) =>
      typeof f?.name === "string" &&
      f.name.length <= 240 &&
      !f.name.includes("..") &&
      !/[\u0000-\u001f\u007f\\]/.test(f.name) &&
      f.name.toLowerCase().endsWith(".epub")
  );
  if (!epubFile) throw new Error("No EPUB file found for this Archive item.");

  const candidate = parseAndValidateTrustedUrl(
    `https://archive.org/download/${encodeURIComponent(iaId)}/${encodeURIComponent(epubFile.name)}`
  );
  if (!candidate) throw new Error("Invalid resolved EPUB URL.");
  return candidate;
}

function buildCachedEpubResponse(arrayBuffer) {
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
      "Content-Disposition": 'attachment; filename="book.epub"',
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "public, max-age=86400, s-maxage=604800",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Libriya-Cache": "HIT",
      Vary: "Sec-Fetch-Site",
    },
  });
}

function buildStreamingEpubResponse(cacheKey, opened) {
  const { reader, initialChunks, initialBytes, declaredSize, controller } = opened;
  const shouldCollect =
    declaredSize === null || declaredSize <= MAX_CACHEABLE_BYTES;

  let collected = shouldCollect ? [...initialChunks] : null;
  let totalBytes = initialBytes;

  const stream = new ReadableStream({
    start(streamController) {
      for (const chunk of initialChunks) {
        streamController.enqueue(chunk);
      }
    },
    async pull(streamController) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          streamController.close();
          if (
            collected &&
            totalBytes >= MIN_EPUB_BYTES &&
            totalBytes <= MAX_CACHEABLE_BYTES
          ) {
            const merged = new Uint8Array(totalBytes);
            let offset = 0;
            for (const c of collected) {
              merged.set(c, offset);
              offset += c.byteLength;
            }
            setCachedEpub(cacheKey, merged.buffer);
          }
          collected = null;
          return;
        }

        if (!value || value.byteLength === 0) return;

        totalBytes += value.byteLength;
        if (totalBytes > MAX_EPUB_BYTES) {
          collected = null;
          await reader.cancel().catch(() => {});
          controller.abort();
          streamController.error(
            new Error("EPUB exceeded maximum allowed size.")
          );
          return;
        }

        if (collected) {
          if (totalBytes <= MAX_CACHEABLE_BYTES) {
            collected.push(value);
          } else {
            collected = null;
          }
        }

        streamController.enqueue(value);
      } catch (err) {
        collected = null;
        streamController.error(err);
      }
    },
    cancel() {
      collected = null;
      reader.cancel().catch(() => {});
      controller.abort();
    },
  });

  const headers = {
    "Content-Type": "application/epub+zip",
    "Content-Disposition": 'attachment; filename="book.epub"',
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Cache-Control": "public, max-age=86400, s-maxage=604800",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-Libriya-Cache": "MISS",
    Vary: "Sec-Fetch-Site",
  };
  if (declaredSize !== null) {
    headers["Content-Length"] = String(declaredSize);
  }

  return new NextResponse(stream, { status: 200, headers });
}

export async function GET(request) {
  const rl = checkRateLimit(request, {
    scope: "proxy-epub",
    limit: 45,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.retryAfterSec);
  }

  const fetchSite = request.headers.get("sec-fetch-site");
  if (
    fetchSite &&
    fetchSite !== "same-origin" &&
    fetchSite !== "same-site" &&
    fetchSite !== "none"
  ) {
    return NextResponse.json(
      { error: "Cross-site requests to the EPUB proxy are forbidden." },
      {
        status: 403,
        headers: { Vary: "Sec-Fetch-Site", "Cache-Control": "no-store" },
      }
    );
  }

  const bookIdParam = request.nextUrl.searchParams.get("bookId");
  const iaIdParam = request.nextUrl.searchParams.get("iaId");
  const epubUrlParam = request.nextUrl.searchParams.get("url");

  let bookId = null;
  let iaId = null;
  let explicitUrl = null;

  if (iaIdParam) {
    if (!isValidIaIdentifier(iaIdParam)) {
      return NextResponse.json(
        { error: "Invalid 'iaId' parameter." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }
    iaId = iaIdParam.trim();
  } else if (bookIdParam) {
    const parsedId = Number.parseInt(bookIdParam, 10);
    if (!isValidBookId(parsedId)) {
      return NextResponse.json(
        { error: "Invalid 'bookId' parameter." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }
    bookId = parsedId;
  } else if (epubUrlParam && epubUrlParam.length <= 2048) {
    const validatedUrl = parseAndValidateTrustedUrl(epubUrlParam, {
      requireEpubPath: true,
    });
    if (!validatedUrl) {
      return NextResponse.json(
        { error: "Untrusted or invalid target EPUB URL." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }
    explicitUrl = validatedUrl;
    const idMatch = validatedUrl.pathname.match(/\/(?:ebooks|cache\/epub)\/(\d+)/);
    if (idMatch?.[1]) {
      const parsedId = Number.parseInt(idMatch[1], 10);
      if (isValidBookId(parsedId)) bookId = parsedId;
    }
  } else {
    return NextResponse.json(
      { error: "Missing 'bookId', 'iaId', or 'url' query parameter." },
      { status: 400 }
    );
  }

  const cacheKey = iaId
    ? `ia:${iaId}`
    : bookId
    ? `book:${bookId}`
    : `url:${explicitUrl.href}`;
  const cached = getCachedEpub(cacheKey);
  if (cached) {
    return buildCachedEpubResponse(cached);
  }

  try {
    let openedStream;

    if (iaId) {
      const directIaUrl = parseAndValidateTrustedUrl(
        `https://archive.org/download/${encodeURIComponent(iaId)}/${encodeURIComponent(iaId)}.epub`
      );
      try {
        openedStream = await raceEpubStreams([directIaUrl], CONNECT_TIMEOUT_MS);
      } catch {
        const metaController = new AbortController();
        const metaTimer = setTimeout(
          () => metaController.abort(),
          CONNECT_TIMEOUT_MS
        );
        let resolvedUrl;
        try {
          resolvedUrl = await resolveInternetArchiveEpubUrl(
            iaId,
            metaController.signal
          );
        } finally {
          clearTimeout(metaTimer);
        }
        openedStream = await raceEpubStreams([resolvedUrl], CONNECT_TIMEOUT_MS);
      }
    } else if (bookId) {
      try {
        openedStream = await raceEpubStreams(
          getFastCompactMirrors(bookId),
          CONNECT_TIMEOUT_MS
        );
      } catch {
        const fallbacks = getFallbackMirrors(bookId);
        if (explicitUrl) fallbacks.push(explicitUrl);
        openedStream = await raceEpubStreams(fallbacks, CONNECT_TIMEOUT_MS);
      }
    } else {
      openedStream = await raceEpubStreams([explicitUrl], CONNECT_TIMEOUT_MS);
    }

    return buildStreamingEpubResponse(cacheKey, openedStream);
  } catch {
    return NextResponse.json(
      { error: "Failed to download EPUB file from trusted mirrors." },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
