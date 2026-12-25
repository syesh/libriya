export const CATALOG_CATEGORIES = [
  { id: "all", label: "All Classics", topic: "" },
  { id: "fiction", label: "Fiction", topic: "fiction" },
  { id: "philosophy", label: "Philosophy", topic: "philosophy" },
  { id: "history", label: "History", topic: "history" },
  { id: "science", label: "Science", topic: "science" },
  { id: "poetry", label: "Poetry", topic: "poetry" },
];

export const CATALOG_SOURCES = [
  { id: "all", label: "All Sources", shortLabel: "All (315k+)" },
  { id: "gutenberg", label: "Project Gutenberg", shortLabel: "Gutenberg" },
  { id: "archive", label: "Internet Archive Libraries", shortLabel: "Archive" },
  { id: "openlibrary", label: "Open Library", shortLabel: "Open Library" },
];

export const DAILY_FEATURED_CLASSICS = [
  {
    id: 1342,
    title: "Pride and Prejudice",
    author: "Jane Austen",
    description:
      "A timeless masterpiece of romantic friction, wit, and social hierarchy in 19th-century England.",
    coverUrl: "https://www.gutenberg.org/cache/epub/1342/pg1342.cover.medium.jpg",
    readTime: "7 hrs read",
  },
  {
    id: 84,
    title: "Frankenstein",
    author: "Mary Wollstonecraft Shelley",
    description:
      "The foundational gothic science fiction novel exploring creation, monsterhood, and ambition.",
    coverUrl: "https://www.gutenberg.org/cache/epub/84/pg84.cover.medium.jpg",
    readTime: "5.5 hrs read",
  },
  {
    id: 2701,
    title: "Moby Dick; Or, The Whale",
    author: "Herman Melville",
    description:
      "An epic nautical journey of obsession, fate, and the relentless pursuit of the white whale.",
    coverUrl: "https://www.gutenberg.org/cache/epub/2701/pg2701.cover.medium.jpg",
    readTime: "14 hrs read",
  },
  {
    id: 1661,
    title: "The Adventures of Sherlock Holmes",
    author: "Arthur Conan Doyle",
    description:
      "Twelve iconic detective mysteries featuring the legendary detective Sherlock Holmes and Dr. Watson.",
    coverUrl: "https://www.gutenberg.org/cache/epub/1661/pg1661.cover.medium.jpg",
    readTime: "6 hrs read",
  },
  {
    id: 11,
    title: "Alice's Adventures in Wonderland",
    author: "Lewis Carroll",
    description:
      "A whimsical journey down the rabbit hole into a surreal realm of mad hatters and Cheshire cats.",
    coverUrl: "https://www.gutenberg.org/cache/epub/11/pg11.cover.medium.jpg",
    readTime: "2.5 hrs read",
  },
  {
    id: 345,
    title: "Dracula",
    author: "Bram Stoker",
    description:
      "The classic epistolary horror novel that introduced Count Dracula to modern dark fantasy.",
    coverUrl: "https://www.gutenberg.org/cache/epub/345/pg345.cover.medium.jpg",
    readTime: "10 hrs read",
  },
  {
    id: 98,
    title: "A Tale of Two Cities",
    author: "Charles Dickens",
    description:
      "'It was the best of times, it was the worst of times' — a sweeping drama set during the French Revolution.",
    coverUrl: "https://www.gutenberg.org/cache/epub/98/pg98.cover.medium.jpg",
    readTime: "9 hrs read",
  },
];

const IA_ID_REGEX = /^[a-zA-Z0-9._-]{2,120}$/;

export function isValidBookId(id) {
  const num = typeof id === "number" ? id : Number.parseInt(String(id), 10);
  return (
    Number.isInteger(num) &&
    num > 0 &&
    num < 10_000_000 &&
    String(num) === String(id).trim()
  );
}

export function isValidIaIdentifier(iaId) {
  return typeof iaId === "string" && IA_ID_REGEX.test(iaId.trim());
}

/**
 * Parses a unified book key:
 * - Gutenberg integer or numeric string: `1342` / `"1342"`
 * - Internet Archive / Open Library book: `"ia--goodytwoshoes00newyiala"`
 */
export function parseBookKey(raw) {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).trim();
  if (!str) return null;

  if (str.startsWith("ia--")) {
    const iaId = str.slice(4);
    if (!isValidIaIdentifier(iaId)) return null;
    return {
      key: `ia--${iaId}`,
      source: "archive",
      gutenbergId: null,
      iaId,
    };
  }

  if (isValidBookId(str)) {
    const num = Number.parseInt(str, 10);
    return {
      key: String(num),
      source: "gutenberg",
      gutenbergId: num,
      iaId: null,
    };
  }

  return null;
}

export function isValidBookKey(raw) {
  return parseBookKey(raw) !== null;
}

export function normalizeBookKey(raw) {
  const parsed = parseBookKey(raw);
  return parsed ? parsed.key : String(raw ?? "");
}

export function getBookOfTheDay(date = new Date()) {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - startOfYear.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);
  return DAILY_FEATURED_CLASSICS[
    Math.abs(dayOfYear) % DAILY_FEATURED_CLASSICS.length
  ];
}

export function formatAuthors(authors) {
  if (!authors || authors.length === 0) {
    return "Unknown Author";
  }
  return authors
    .map((a) => {
      const name = typeof a === "string" ? a : a?.name || "";
      if (!name) return "";
      if (!name.includes(",")) return name.trim();
      return name
        .split(",")
        .reverse()
        .map((part) => part.trim())
        .filter(Boolean)
        .join(" ");
    })
    .filter(Boolean)
    .join(", ") || "Unknown Author";
}

/**
 * Builds fast cover candidates with www.gutenberg.org first (0.2s) and automatic mirror fallbacks.
 */
export function buildCoverCandidates(rawUrl, bookId) {
  const urls = [];
  const parsedKey = parseBookKey(bookId);

  if (parsedKey?.source === "gutenberg" && parsedKey.gutenbergId) {
    const id = parsedKey.gutenbergId;
    urls.push(
      `https://www.gutenberg.org/cache/epub/${id}/pg${id}.cover.medium.jpg`,
      `https://gutenberg.nabasny.com/cache/epub/${id}/pg${id}.cover.medium.jpg`,
      `https://gutenberg.pglaf.org/cache/epub/${id}/pg${id}.cover.medium.jpg`
    );
  }

  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === "http:") parsed.protocol = "https:";
      if (parsed.protocol === "https:") {
        if (parsed.hostname.endsWith("gutenberg.org")) {
          urls.unshift(`https://www.gutenberg.org${parsed.pathname}`);
        } else {
          urls.unshift(parsed.href);
        }
        urls.push(parsed.href);
      }
    } catch {
      // ignore invalid URL
    }
  }

  if (parsedKey?.source === "archive" && parsedKey.iaId) {
    urls.push(`https://archive.org/services/img/${encodeURIComponent(parsedKey.iaId)}`);
  }

  return Array.from(new Set(urls));
}

export function getCoverUrl(book) {
  const candidates = buildCoverCandidates(book?.formats?.["image/jpeg"] || "", book?.id);
  return candidates[0] || "";
}

export function getEpubProxyUrl(bookOrId) {
  const rawId = typeof bookOrId === "object" && bookOrId !== null ? bookOrId.id : bookOrId;
  const parsed = parseBookKey(rawId);
  if (parsed?.source === "gutenberg") {
    return `/api/proxy-epub?bookId=${parsed.gutenbergId}`;
  }
  if (parsed?.source === "archive") {
    return `/api/proxy-epub?iaId=${encodeURIComponent(parsed.iaId)}`;
  }

  if (typeof bookOrId === "object" && bookOrId?.formats) {
    const rawUrl =
      bookOrId.formats["application/epub+zip"] ||
      bookOrId.formats["application/epub+zip; charset=utf-8"] ||
      bookOrId.formats["application/epub3+zip"];
    if (rawUrl) return `/api/proxy-epub?url=${encodeURIComponent(rawUrl)}`;
  }
  return null;
}

export function getSourceBadge(book) {
  if (book?.source === "openlibrary") return "Open Library";
  if (book?.source === "archive" || String(book?.id || "").startsWith("ia--")) {
    return "Internet Archive";
  }
  return "Gutenberg";
}

export function sanitizeRedirectPath(rawPath) {
  if (!rawPath) return "/";
  if (!rawPath.startsWith("/") || rawPath.startsWith("//")) {
    return "/";
  }
  return rawPath;
}
