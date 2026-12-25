import { fetchGutendexBook, fetchGutendexCatalog } from "./gutendex";
import { parseBookKey } from "@/lib/bookUtils";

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

// Verified public-library / university public-domain collections on Internet Archive (100% legal, curated)
const VERIFIED_IA_COLLECTIONS =
  "(americana OR bostonpubliclibrary OR nypl OR toronto OR library_of_congress OR biodiversity OR university_of_california_libraries)";

const LANG_TO_IA = {
  en: "eng OR English",
  fr: "fre OR French",
  de: "ger OR German",
  es: "spa OR Spanish",
};

function sanitizeLuceneTerm(str) {
  return str.replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, " ").trim().slice(0, 120);
}

function normalizeIaLanguage(raw) {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (!first) return ["en"];
  const lower = String(first).toLowerCase();
  if (lower.startsWith("en")) return ["en"];
  if (lower.startsWith("fr")) return ["fr"];
  if (lower.startsWith("de") || lower.startsWith("ger")) return ["de"];
  if (lower.startsWith("es") || lower.startsWith("spa")) return ["es"];
  return [lower.slice(0, 2)];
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
    bookshelves: ["Internet Archive Verified Libraries"],
    languages: normalizeIaLanguage(doc.language),
    download_count: Number(doc.downloads) || 0,
    year: doc.year ? String(doc.year) : undefined,
    source: "archive",
    formats: {
      "image/jpeg": `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
      "application/epub+zip": `https://archive.org/download/${encodeURIComponent(doc.identifier)}/${encodeURIComponent(doc.identifier)}.epub`,
    },
  };
}

export async function fetchInternetArchiveCatalog({
  page = 1,
  search = "",
  topic = "",
  languages = "",
  sort = "popular",
  rows = 24,
  timeoutMs = 8000,
}) {
  const clauses = [
    "mediatype:texts",
    "format:EPUB",
    "-access-restricted-item:true",
    `collection:${VERIFIED_IA_COLLECTIONS}`,
  ];

  const cleanSearch = sanitizeLuceneTerm(search);
  const cleanTopic = sanitizeLuceneTerm(topic);
  if (cleanSearch) {
    clauses.push(`(title:(${cleanSearch}) OR creator:(${cleanSearch}) OR subject:(${cleanSearch}))`);
  } else if (cleanTopic) {
    clauses.push(`subject:(${cleanTopic})`);
  }

  if (languages && LANG_TO_IA[languages]) {
    clauses.push(`language:(${LANG_TO_IA[languages]})`);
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
  const results = docs
    .filter((d) => d?.identifier && d?.title)
    .map(normalizeIaDoc);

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
  languages = "",
  sort = "popular",
  limit = 24,
  timeoutMs = 8000,
}) {
  const params = new URLSearchParams({
    ebook_access: "public",
    has_fulltext: "true",
    limit: String(limit),
    page: String(page),
    fields: "key,title,author_name,cover_i,ia,first_publish_year,language,subject,edition_count",
  });

  const qParts = [];
  if (search.trim()) {
    qParts.push(search.trim());
  } else if (topic.trim()) {
    qParts.push(`subject:${topic.trim()}`);
  } else {
    qParts.push("subject:classic");
  }
  if (languages.trim()) {
    const olLang =
      languages === "en"
        ? "eng"
        : languages === "fr"
        ? "fre"
        : languages === "de"
        ? "ger"
        : languages === "es"
        ? "spa"
        : languages;
    qParts.push(`language:${olLang}`);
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

  // Only include works that have a verified public Internet Archive identifier for EPUB playback
  const seenIa = new Set();
  const results = [];
  for (const doc of docs) {
    const iaId = Array.isArray(doc.ia)
      ? doc.ia.find((id) => typeof id === "string" && /^[a-zA-Z0-9._-]{2,120}$/.test(id))
      : null;
    if (!iaId || seenIa.has(iaId)) continue;
    seenIa.add(iaId);

    const coverUrl = doc.cover_i
      ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
      : `https://archive.org/services/img/${encodeURIComponent(iaId)}`;

    results.push({
      id: `ia--${iaId}`,
      title: doc.title || iaId,
      authors: (doc.author_name || []).map((name) => ({ name: String(name) })),
      subjects: (doc.subject || []).slice(0, 8),
      bookshelves: ["Open Library Public Domain"],
      languages: normalizeIaLanguage(doc.language),
      download_count: (Number(doc.edition_count) || 1) * 150,
      year: doc.first_publish_year ? String(doc.first_publish_year) : undefined,
      source: "openlibrary",
      formats: {
        "image/jpeg": coverUrl,
        "application/epub+zip": `https://archive.org/download/${encodeURIComponent(iaId)}/${encodeURIComponent(iaId)}.epub`,
      },
    });
  }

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

/**
 * Federated catalog query across Project Gutenberg, Internet Archive Verified Libraries,
 * and Open Library Public Domain — all 100% free, legal public-domain sources.
 */
export async function fetchMultiSourceCatalog({
  page = 1,
  search = "",
  topic = "",
  languages = "",
  sort = "popular",
  source = "all",
  timeoutMs = 8000,
}) {
  if (source === "gutenberg") {
    const data = await fetchGutendexCatalog({
      page,
      search,
      topic,
      languages,
      sort,
      timeoutMs,
    });
    return {
      ...data,
      results: (data.results || []).map((b) => ({ ...b, source: "gutenberg" })),
    };
  }

  if (source === "archive") {
    return fetchInternetArchiveCatalog({
      page,
      search,
      topic,
      languages,
      sort,
      timeoutMs,
    });
  }

  if (source === "openlibrary") {
    return fetchOpenLibraryCatalog({
      page,
      search,
      topic,
      languages,
      sort,
      timeoutMs,
    });
  }

  // source === "all": Run Gutenberg + Internet Archive Verified Libraries in parallel and interleave!
  const [pgRes, iaRes] = await Promise.allSettled([
    fetchGutendexCatalog({ page, search, topic, languages, sort, timeoutMs }),
    fetchInternetArchiveCatalog({
      page,
      search,
      topic,
      languages,
      sort,
      rows: 12,
      timeoutMs,
    }),
  ]);

  const pgData = pgRes.status === "fulfilled" ? pgRes.value : null;
  const iaData = iaRes.status === "fulfilled" ? iaRes.value : null;

  if (!pgData && !iaData) {
    throw new Error("All upstream catalog sources failed.");
  }

  const pgBooks = (pgData?.results || []).slice(0, 20).map((b) => ({
    ...b,
    source: "gutenberg",
  }));
  const iaBooks = iaData?.results || [];

  // Interleave smoothly (2 Gutenberg, 1 Internet Archive) for a balanced, rich discovery feed
  const merged = [];
  let p = 0;
  let a = 0;
  while (p < pgBooks.length || a < iaBooks.length) {
    if (p < pgBooks.length) merged.push(pgBooks[p++]);
    if (p < pgBooks.length) merged.push(pgBooks[p++]);
    if (a < iaBooks.length) merged.push(iaBooks[a++]);
  }

  return {
    count: (pgData?.count || 0) + (iaData?.count || 0),
    next: pgData?.next || iaData?.next || null,
    previous: page > 1 ? `page=${page - 1}` : null,
    results: merged,
  };
}
