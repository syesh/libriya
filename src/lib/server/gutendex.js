const TTL_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ENTRIES = 120;
const responseCache = new Map();
function getCached(key) {
    const entry = responseCache.get(key);
    if (!entry)
        return null;
    if (Date.now() > entry.expiresAt) {
        responseCache.delete(key);
        return null;
    }
    return entry.value;
}
function setCached(key, value) {
    if (responseCache.size >= MAX_ENTRIES) {
        const oldestKey = responseCache.keys().next().value;
        if (oldestKey)
            responseCache.delete(oldestKey);
    }
    responseCache.set(key, { value, expiresAt: Date.now() + TTL_MS });
}
export async function fetchGutendexCatalog(options) {
    const params = new URLSearchParams();
    if (options.ids) {
        params.set("ids", options.ids);
    }
    else {
        params.set("page", String(options.page && options.page > 0 ? options.page : 1));
        if (options.search?.trim()) {
            params.set("search", options.search.trim());
        }
        else if (options.topic?.trim()) {
            params.set("topic", options.topic.trim());
        }
        if (options.languages?.trim()) {
            params.set("languages", options.languages.trim());
        }
        if (options.sort && ["popular", "ascending", "descending"].includes(options.sort) && options.sort !== "popular") {
            params.set("sort", options.sort);
        }
    }
    const url = `https://gutendex.com/books/?${params.toString()}`;
    const cached = getCached(url);
    if (cached)
        return cached;
    const timeoutMs = options.timeoutMs ?? 8_000;
    const res = await fetch(url, {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0 (compatible; Libriya/1.0)",
        },
    });
    if (!res.ok) {
        throw new Error(`Gutendex catalog error (HTTP ${res.status})`);
    }
    const data = (await res.json());
    setCached(url, data);
    return data;
}
export async function fetchGutendexBook(bookId) {
    const url = `https://gutendex.com/books/${bookId}`;
    const cached = getCached(url);
    if (cached)
        return cached;
    const res = await fetch(url, {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(10_000),
        headers: {
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0 (compatible; Libriya/1.0)",
        },
    });
    if (!res.ok) {
        throw new Error(`Book #${bookId} not found (HTTP ${res.status})`);
    }
    const data = (await res.json());
    setCached(url, data);
    return data;
}
