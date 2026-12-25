import { fetchGutendexBook, fetchGutendexCatalog } from "./gutendex";
import {
  CATALOG_PAGE_SIZE,
  isCleanEnglishBook,
  parseBookKey,
} from "@/lib/bookUtils";

const TTL_MS = 15 * 60 * 1000;
const MAX_CACHE = 120;
const sourceCache = new Map();

function getCached(key) {
  const entry = sourceCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    sourceCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  if (sourceCache.size >= MAX_CACHE) {
    const oldest = sourceCache.keys().next().value;
    if (oldest) sourceCache.delete(oldest);
  }
  sourceCache.set(key, { value, expiresAt: Date.now() + TTL_MS });
}

// Verified institutional library collections on Internet Archive (100% legal, curated)
const VERIFIED_IA_COLLECTIONS =
  "(americana OR bostonpubliclibrary OR nypl OR toronto OR library_of_congress OR biodiversity OR university_of_california_libraries)";

const IA_QUALITY_EXCLUSIONS =
  "-title:(dictionary OR romanized OR vocabulary OR glossary OR lexicon OR almanac OR catalogue OR directory OR proceedings OR bulletin OR bibliography OR census OR grammar OR primer OR annual)";

function sanitizeLuceneTerm(str) {
  return str.replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, " ").trim().slice(0, 120);
}

function normalizeIaLanguages(raw) {
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  if (list.length === 0) return ["en"];
  return list
    .map((entry) => {
      const lower = String(entry || "").toLowerCase().trim();
      if (lower === "eng" || lower === "english" || lower === "en") return "en";
      return lower;
    })
    .filter(Boolean);
}

function normalizeIaDoc(doc) {
  const creators = Array.isArray(doc.creator)
    ? doc.creator
    : doc.creator
    ? [doc.creator]
    : [];
  const subjects = Array.isArray(doc.subject)
    ? doc.subject
    : doc.subject
    ? [doc.subject]
    : [];

  return {
    id: `ia--${doc.identifier}`,
    title: doc.title || doc.identifier,
    authors: creators.map((name) => ({ name: String(name) })),
    subjects: subjects.map(String).slice(0, 8),
    bookshelves: [],
    languages: normalizeIaLanguages(doc.language),
    download_count: Number(doc.downloads) || 0,
    year: doc.year ? String(doc.year) : undefined,
    source: "archive",
    formats: {
      "image/jpeg": `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
      "application/epub+zip": `https://archive.org/download/${encodeURIComponent(doc.identifier)}/${encodeURIComponent(doc.identifier)}.epub`,
    },
  };
}

function dedupeCleanEnglish(books) {
  const seen = new Set();
  const clean = [];
  for (const book of books) {
    if (!isCleanEnglishBook(book)) continue;
    const dedupeKey = `${String(book.title).toLowerCase().replace(/[^a-z0-9]/g, "")}::${String(
      book.authors?.[0]?.name || ""
    )
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    clean.push(book);
  }
  return clean;
}

export async function fetchInternetArchiveCatalog({
  page = 1,
  search = "",
  topic = "",
  sort = "popular",
  rows = 32,
  timeoutMs = 8000,
}) {
  const clauses = [
    "mediatype:texts",
    "format:EPUB",
    "-access-restricted-item:true",
    `collection:${VERIFIED_IA_COLLECTIONS}`,
    "language:(eng OR English)",
    IA_QUALITY_EXCLUSIONS,
  ];

  const cleanSearch = sanitizeLuceneTerm(search);
  const cleanTopic = sanitizeLuceneTerm(topic);
  if (cleanSearch) {
    clauses.push(
      `(title:(${cleanSearch}) OR creator:(${cleanSearch}) OR subject:(${cleanSearch}))`
    );
  } else if (cleanTopic) {
    clauses.push(`subject:(${cleanTopic})`);
  }

  const sortParam =
    sort === "descending"
      ? "publicdate desc"
      : sort === "ascending"
      ? "date asc"
      : "downloads desc";

  const params = new URLSearchParams({
    q: clauses.join(" AND "),
    output: "json",
    rows: String(rows),
    page: String(page),
  });
  for (const field of [
    "identifier",
    "title",
    "creator",
    "downloads",
    "language",
    "subject",
    "year",
  ]) {
    params.append("fl[]", field);
  }
  params.append("sort[]", sortParam);

  const url = `https://archive.org/advancedsearch.php?${params.toString()}`;
  const cached = getCached(url);
  if (cached) return cached;

  const res = await fetch(url, {
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0 (compatible; Libriya/1.0)",
    },
  });

  if (!res.ok) {
    throw new Error(`Internet Archive HTTP ${res.status}`);
  }

  const json = await res.json();
  const numFound = Number(json?.response?.numFound) || 0;
  const docs = Array.isArray(json?.response?.docs) ? json.response.docs : [];
  const results = dedupeCleanEnglish(
    docs.filter((d) => d?.identifier && d?.title).map(normalizeIaDoc)
  );

  const output = {
    count: numFound,
    next: page * rows < numFound ? `page=${page + 1}` : null,
    previous: page > 1 ? `page=${page - 1}` : null,
    results,
  };

  setCached(url, output);
  return output;
}

export async function fetchOpenLibraryCatalog({
  page = 1,
  search = "",
  topic = "",
  sort = "popular",
  limit = 32,
  timeoutMs = 8000,
}) {
  const params = new URLSearchParams({
    ebook_access: "public",
    has_fulltext: "true",
    limit: String(limit),
    page: String(page),
    fields:
      "key,title,author_name,cover_i,ia,first_publish_year,language,subject,edition_count",
  });

  const qParts = ["language:eng"];
  const cleanSearch = sanitizeLuceneTerm(search);
  const cleanTopic = sanitizeLuceneTerm(topic);
  if (cleanSearch) {
    qParts.push(cleanSearch);
  } else if (cleanTopic) {
    qParts.push(`subject:${cleanTopic}`);
  } else {
    qParts.push("subject:classic");
  }
  params.set("q", qParts.join(" "));

  if (sort === "descending") {
    params.set("sort", "new");
  } else if (sort === "ascending") {
    params.set("sort", "old");
  }

  const url = `https://openlibrary.org/search.json?${params.toString()}`;
  const cached = getCached(url);
  if (cached) return cached;

  const res = await fetch(url, {
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0 (compatible; Libriya/1.0)",
    },
  });

  if (!res.ok) {
    throw new Error(`Open Library HTTP ${res.status}`);
  }

  const json = await res.json();
  const numFound = Number(json?.numFound) || 0;
  const docs = Array.isArray(json?.docs) ? json.docs : [];

  const seenIa = new Set();
  const rawResults = [];
  for (const doc of docs) {
    const iaId = Array.isArray(doc.ia)
      ? doc.ia.find(
          (id) => typeof id === "string" && /^[a-zA-Z0-9._-]{2,120}$/.test(id)
        )
      : null;
    if (!iaId || seenIa.has(iaId)) continue;
    seenIa.add(iaId);

    const coverUrl = doc.cover_i
      ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
      : `https://archive.org/services/img/${encodeURIComponent(iaId)}`;

    rawResults.push({
      id: `ia--${iaId}`,
      title: doc.title || iaId,
      authors: (doc.author_name || []).map((name) => ({ name: String(name) })),
      subjects: (doc.subject || []).slice(0, 8),
      bookshelves: [],
      languages: normalizeIaLanguages(doc.language),
      download_count: (Number(doc.edition_count) || 1) * 150,
      year: doc.first_publish_year ? String(doc.first_publish_year) : undefined,
      source: "openlibrary",
      formats: {
        "image/jpeg": coverUrl,
        "application/epub+zip": `https://archive.org/download/${encodeURIComponent(iaId)}/${encodeURIComponent(iaId)}.epub`,
      },
    });
  }

  const results = dedupeCleanEnglish(rawResults);

  const output = {
    count: numFound,
    next: page * limit < numFound ? `page=${page + 1}` : null,
    previous: page > 1 ? `page=${page - 1}` : null,
    results,
  };

  setCached(url, output);
  return output;
}

export async function fetchArchiveBookMetadata(iaId) {
  const url = `https://archive.org/metadata/${encodeURIComponent(iaId)}/metadata`;
  const cached = getCached(url);
  if (cached) return cached;

  const res = await fetch(url, {
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(8000),
    headers: {
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0 (compatible; Libriya/1.0)",
    },
  });

  if (!res.ok) {
    throw new Error(`Archive metadata HTTP ${res.status}`);
  }

  const json = await res.json();
  const meta = json?.result || {};
  const normalized = normalizeIaDoc({
    identifier: iaId,
    title: meta.title || iaId,
    creator: meta.creator,
    subject: meta.subject,
    language: meta.language,
    year: meta.year || meta.date,
    downloads: 0,
  });

  setCached(url, normalized);
  return normalized;
}

export async function fetchUnifiedBook(rawId) {
  const parsed = parseBookKey(rawId);
  if (!parsed) throw new Error("Invalid book identifier.");
  if (parsed.source === "archive") {
    return fetchArchiveBookMetadata(parsed.iaId);
  }
  const pgBook = await fetchGutendexBook(parsed.gutenbergId);
  return { ...pgBook, source: "gutenberg" };
}

async function fetchBatchForSource({
  upstreamPage,
  search,
  topic,
  sort,
  source,
  timeoutMs,
}) {
  if (source === "gutenberg") {
    const data = await fetchGutendexCatalog({
      page: upstreamPage,
      search,
      topic,
      languages: "en",
      sort,
      timeoutMs,
    });
    const clean = dedupeCleanEnglish(
      (data.results || []).map((b) => ({ ...b, source: "gutenberg" }))
    );
    return { count: data.count || 0, hasMore: Boolean(data.next), results: clean };
  }

  if (source === "archive") {
    const data = await fetchInternetArchiveCatalog({
      page: upstreamPage,
      search,
      topic,
      sort,
      rows: 32,
      timeoutMs,
    });
    return { count: data.count || 0, hasMore: Boolean(data.next), results: data.results };
  }

  if (source === "openlibrary") {
    const data = await fetchOpenLibraryCatalog({
      page: upstreamPage,
      search,
      topic,
      sort,
      limit: 32,
      timeoutMs,
    });
    return { count: data.count || 0, hasMore: Boolean(data.next), results: data.results };
  }

  // source === "all": Run English Gutenberg + English Archive Libraries in parallel and interleave
  const pgTimeout = topic ? Math.min(timeoutMs, 4500) : timeoutMs;
  const [pgRes, iaRes] = await Promise.allSettled([
    fetchGutendexCatalog({
      page: upstreamPage,
      search,
      topic,
      languages: "en",
      sort,
      timeoutMs: pgTimeout,
    }),
    fetchInternetArchiveCatalog({
      page: upstreamPage,
      search,
      topic,
      sort,
      rows: 24,
      timeoutMs,
    }),
  ]);

  const pgData = pgRes.status === "fulfilled" ? pgRes.value : null;
  const iaData = iaRes.status === "fulfilled" ? iaRes.value : null;

  if (!pgData && !iaData) {
    throw new Error("All upstream catalog sources failed.");
  }

  const pgBooks = dedupeCleanEnglish(
    (pgData?.results || []).map((b) => ({ ...b, source: "gutenberg" }))
  );
  const iaBooks = iaData?.results || [];

  // Interleave 3 Gutenberg : 1 Archive so classic literature leads with rich variety
  const merged = [];
  let p = 0;
  let a = 0;
  while (p < pgBooks.length || a < iaBooks.length) {
    if (p < pgBooks.length) merged.push(pgBooks[p++]);
    if (p < pgBooks.length) merged.push(pgBooks[p++]);
    if (p < pgBooks.length) merged.push(pgBooks[p++]);
    if (a < iaBooks.length) merged.push(iaBooks[a++]);
  }

  return {
    count: (pgData?.count || 0) + (iaData?.count || 0),
    hasMore: Boolean(pgData?.next || iaData?.next),
    results: dedupeCleanEnglish(merged),
  };
}

/**
 * Curated English-only federated catalog query returning a consistent
 * 4-column x 2-row (8 books) page slice with zero duplicates or low-quality entries.
 */
export async function fetchMultiSourceCatalog({
  page = 1,
  search = "",
  topic = "",
  sort = "popular",
  source = "all",
  pageSize = CATALOG_PAGE_SIZE,
  timeoutMs = 8000,
}) {
  const BATCH_VIRTUAL_SIZE = 24; // 3 UI pages of 8 books per cached upstream batch
  const zeroIdxStart = (page - 1) * pageSize;
  const upstreamPage = Math.floor(zeroIdxStart / BATCH_VIRTUAL_SIZE) + 1;
  const localOffset = zeroIdxStart % BATCH_VIRTUAL_SIZE;

  const primary = await fetchBatchForSource({
    upstreamPage,
    search,
    topic,
    sort,
    source,
    timeoutMs,
  });

  let pool = primary.results;
  let hasMoreUpstream = primary.hasMore;

  // If quality filtering trimmed the batch below localOffset + pageSize, top up quickly from next upstream page
  if (pool.length < localOffset + pageSize && hasMoreUpstream) {
    try {
      const nextBatch = await fetchBatchForSource({
        upstreamPage: upstreamPage + 1,
        search,
        topic,
        sort,
        source,
        timeoutMs: Math.min(timeoutMs, 4000),
      });
      pool = dedupeCleanEnglish([...pool, ...nextBatch.results]);
      hasMoreUpstream = nextBatch.hasMore;
    } catch {
      // Use what we have
    }
  }

  const slice = pool.slice(localOffset, localOffset + pageSize);
  const hasNext =
    pool.length > localOffset + pageSize ||
    (slice.length === pageSize && hasMoreUpstream);

  return {
    count: primary.count,
    pageSize,
    next: hasNext ? `page=${page + 1}` : null,
    previous: page > 1 ? `page=${page - 1}` : null,
    results: slice,
  };
}
