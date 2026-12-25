export const CATALOG_PAGE_SIZE = 8; // Consistent 4-column x 2-row gallery grid

export const CATALOG_CATEGORIES = [
  { id: "all", label: "All", topic: "" },
  { id: "fiction", label: "Fiction", topic: "fiction" },
  { id: "philosophy", label: "Philosophy", topic: "philosophy" },
  { id: "history", label: "History", topic: "history" },
  { id: "science", label: "Science", topic: "science" },
  { id: "poetry", label: "Poetry", topic: "poetry" },
  { id: "adventure", label: "Adventure", topic: "adventure" },
];

export const CATALOG_SOURCES = [
  { id: "all", label: "All Libraries", shortLabel: "All Libraries" },
  { id: "gutenberg", label: "Gutenberg Library", shortLabel: "Gutenberg" },
  { id: "archive", label: "Archive Libraries", shortLabel: "Archive" },
  { id: "openlibrary", label: "Open Library", shortLabel: "Open Library" },
];

export const DAILY_FEATURED_CLASSICS = [
  {
    id: 1342,
    title: "Pride and Prejudice",
    author: "Jane Austen",
    description:
      "An incisive comedy of manners following Elizabeth Bennet as she navigates Georgian society, family pressures, and the proud, enigmatic Mr. Darcy.",
    coverUrl: "https://www.gutenberg.org/cache/epub/1342/pg1342.cover.medium.jpg",
    readTime: "7 hr read",
  },
  {
    id: 84,
    title: "Frankenstein",
    author: "Mary Wollstonecraft Shelley",
    description:
      "A haunting meditation on ambition, creation, and solitude as Victor Frankenstein confronts the living consequences of his restless genius.",
    coverUrl: "https://www.gutenberg.org/cache/epub/84/pg84.cover.medium.jpg",
    readTime: "5.5 hr read",
  },
  {
    id: 2701,
    title: "Moby-Dick",
    author: "Herman Melville",
    description:
      "An unforgettable maritime odyssey aboard the Pequod, tracing Captain Ahab's consuming pursuit of the great white whale across uncharted seas.",
    coverUrl: "https://www.gutenberg.org/cache/epub/2701/pg2701.cover.medium.jpg",
    readTime: "14 hr read",
  },
  {
    id: 1661,
    title: "The Adventures of Sherlock Holmes",
    author: "Arthur Conan Doyle",
    description:
      "Twelve razor-sharp mysteries set in fog-lit Victorian London, showcasing the deductive brilliance of Sherlock Holmes and Dr. John Watson.",
    coverUrl: "https://www.gutenberg.org/cache/epub/1661/pg1661.cover.medium.jpg",
    readTime: "6 hr read",
  },
  {
    id: 1260,
    title: "Jane Eyre",
    author: "Charlotte Brontë",
    description:
      "A fierce, deeply felt portrait of independence and moral courage as an orphaned governess finds love and hidden truths at Thornfield Hall.",
    coverUrl: "https://www.gutenberg.org/cache/epub/1260/pg1260.cover.medium.jpg",
    readTime: "11 hr read",
  },
  {
    id: 768,
    title: "Wuthering Heights",
    author: "Emily Brontë",
    description:
      "Set upon the windswept Yorkshire moors, a brooding chronicle of devotion, pride, and generational reckoning between Catherine and Heathcliff.",
    coverUrl: "https://www.gutenberg.org/cache/epub/768/pg768.cover.medium.jpg",
    readTime: "8 hr read",
  },
  {
    id: 1400,
    title: "Great Expectations",
    author: "Charles Dickens",
    description:
      "Pip's coming-of-age journey from the Kent marshes to London society, illuminated by unforgettable characters and hard-won humility.",
    coverUrl: "https://www.gutenberg.org/cache/epub/1400/pg1400.cover.medium.jpg",
    readTime: "11 hr read",
  },
  {
    id: 174,
    title: "The Picture of Dorian Gray",
    author: "Oscar Wilde",
    description:
      "A glittering, darkly philosophical tale of beauty, vanity, and conscience as a young man remains ageless while his hidden portrait bears every sin.",
    coverUrl: "https://www.gutenberg.org/cache/epub/174/pg174.cover.medium.jpg",
    readTime: "5 hr read",
  },
  {
    id: 2680,
    title: "Meditations",
    author: "Marcus Aurelius",
    description:
      "Private evening reflections of a Roman emperor on stillness, duty, resilience, and living with clarity amid an unpredictable world.",
    coverUrl: "https://www.gutenberg.org/cache/epub/2680/pg2680.cover.medium.jpg",
    readTime: "4 hr read",
  },
  {
    id: 205,
    title: "Walden",
    author: "Henry David Thoreau",
    description:
      "Two quiet years of deliberate living beside Walden Pond—an enduring lyrical inquiry into simplicity, solitude, and attentiveness to nature.",
    coverUrl: "https://www.gutenberg.org/cache/epub/205/pg205.cover.medium.jpg",
    readTime: "7.5 hr read",
  },
  {
    id: 1184,
    title: "The Count of Monte Cristo",
    author: "Alexandre Dumas",
    description:
      "Wrongfully imprisoned and reborn in exile, Edmond Dantès orchestrates a sweeping saga of patience, reinvention, and justice.",
    coverUrl: "https://www.gutenberg.org/cache/epub/1184/pg1184.cover.medium.jpg",
    readTime: "24 hr read",
  },
  {
    id: 98,
    title: "A Tale of Two Cities",
    author: "Charles Dickens",
    description:
      "Spanning London and revolutionary Paris, a stirring story of sacrifice, resurrection, and quiet heroism during an age of upheaval.",
    coverUrl: "https://www.gutenberg.org/cache/epub/98/pg98.cover.medium.jpg",
    readTime: "9 hr read",
  },
  {
    id: 345,
    title: "Dracula",
    author: "Bram Stoker",
    description:
      "Told through journals, letters, and ship logs, an atmospheric gothic thriller tracing a shadow crossing from Transylvania to Victorian England.",
    coverUrl: "https://www.gutenberg.org/cache/epub/345/pg345.cover.medium.jpg",
    readTime: "10 hr read",
  },
  {
    id: 11,
    title: "Alice's Adventures in Wonderland",
    author: "Lewis Carroll",
    description:
      "A playful triumph of linguistic wit and dreamlike wonder, following Alice through an upside-down world of riddles and curious company.",
    coverUrl: "https://www.gutenberg.org/cache/epub/11/pg11.cover.medium.jpg",
    readTime: "2.5 hr read",
  },
  {
    id: 158,
    title: "Emma",
    author: "Jane Austen",
    description:
      "Clever, self-assured Emma Woodhouse delights in matchmaking for her neighbors in Highbury—only to discover how much she has yet to learn about her own heart.",
    coverUrl: "https://www.gutenberg.org/cache/epub/158/pg158.cover.medium.jpg",
    readTime: "10 hr read",
  },
  {
    id: 120,
    title: "Treasure Island",
    author: "Robert Louis Stevenson",
    description:
      "Young Jim Hawkins uncovers a sea captain's map and sets sail on a brisk, atmospheric adventure of mutiny, courage, and hidden gold.",
    coverUrl: "https://www.gutenberg.org/cache/epub/120/pg120.cover.medium.jpg",
    readTime: "4.5 hr read",
  },
  {
    id: 514,
    title: "Little Women",
    author: "Louisa May Alcott",
    description:
      "A warm, deeply human portrait of the four March sisters growing from childhood dreams into artistic ambition, family devotion, and adulthood.",
    coverUrl: "https://www.gutenberg.org/cache/epub/514/pg514.cover.medium.jpg",
    readTime: "12 hr read",
  },
  {
    id: 76,
    title: "Adventures of Huckleberry Finn",
    author: "Mark Twain",
    description:
      "Drifting down the Mississippi River on a raft, Huck and Jim navigate conscience, freedom, and the vivid mosaic of American life.",
    coverUrl: "https://www.gutenberg.org/cache/epub/76/pg76.cover.medium.jpg",
    readTime: "7 hr read",
  },
  {
    id: 1727,
    title: "The Odyssey",
    author: "Homer",
    description:
      "The timeless ten-year voyage home across mythic seas, celebrating resourcefulness, loyalty, and the enduring pull of Ithaca.",
    coverUrl: "https://www.gutenberg.org/cache/epub/1727/pg1727.cover.medium.jpg",
    readTime: "9 hr read",
  },
  {
    id: 2554,
    title: "Crime and Punishment",
    author: "Fyodor Dostoevsky",
    description:
      "A gripping psychological portrait of guilt, redemption, and moral awakening set amid the intense summer streets of St. Petersburg.",
    coverUrl: "https://www.gutenberg.org/cache/epub/2554/pg2554.cover.medium.jpg",
    readTime: "13 hr read",
  },
  {
    id: 1322,
    title: "Leaves of Grass",
    author: "Walt Whitman",
    description:
      "Expansive, musical free verse celebrating the open road, human kinship, and the luminous ordinary details of everyday life.",
    coverUrl: "https://www.gutenberg.org/cache/epub/1322/pg1322.cover.medium.jpg",
    readTime: "6 hr read",
  },
];

// Deterministic PRNG (Mulberry32) for non-repeating daily Book of the Day cycles
function mulberry32(seed) {
  let t = seed >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function getShuffledOrder(length, cycleSeed) {
  const order = Array.from({ length }, (_, idx) => idx);
  const rand = mulberry32(cycleSeed * 2654435761 + 1013904223);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Selects a distinct Book of the Day every UTC calendar day without repeating
 * any eligible title until the entire catalog cycle has been featured, then
 * seamlessly starts a fresh non-repeating cycle.
 */
export function getBookOfTheDay(date = new Date()) {
  const count = DAILY_FEATURED_CLASSICS.length;
  const utcDayIndex = Math.floor(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) /
      86_400_000
  );
  const cycleNumber = Math.floor(utcDayIndex / count);
  const dayInCycle = ((utcDayIndex % count) + count) % count;
  const order = getShuffledOrder(count, cycleNumber);
  return DAILY_FEATURED_CLASSICS[order[dayInCycle]];
}

// Strict English-only book quality filter: rejects multilingual, romanized,
// dictionary/reference/administrative entries and non-Latin titles.
const BLOCKED_BOOK_IDS = new Set(["ia--romanizedschool00socigoog"]);

const NON_LATIN_SCRIPT_REGEX =
  /[\u0370-\u03FF\u0400-\u04FF\u0590-\u06FF\u0900-\u097F\u0980-\u0DFF\u0E00-\u0E7F\u1100-\u11FF\u3000-\u9FFF\uAC00-\uD7AF]/;

const EXCLUDED_BOOK_PATTERNS =
  /\b(romanized|dictionary|dictionaries|lexicon|glossary|glossaries|vocabulary|vocabularies|phrase-?book|polyglot|bilingual|multilingual|transliterat\w*|urdu|hindi|hindustani|sanskrit|arabic|persian|bengali|tamil|telugu|marathi|gujarati|punjabi|esperanto|volap[uü]k|latin-english|english-latin|french-english|english-french|german-english|english-german|spanish-english|english-spanish|italian-english|english-italian|greek-english|english-greek|hebrew-english|english-hebrew|russian-english|english-russian|chinese-english|english-chinese|japanese-english|english-japanese|dutch-english|english-dutch|school dictionary|pocket dictionary|pronouncing dictionary|etymological|concordance|bibliography|bibliographies|catalogue|catalog of|directory of|city directory|gazetteer|record of service|vital records|genealog\w*|almanac|annual report|biennial report|proceedings of|transactions of|bulletin of|census of|parliamentary|statutes of|ordinances of|minutes of|official gazette|register of|index to|microform|year-?book|syllabus of|grammar of the|elements of .* grammar|first reader|primer of|speller|spelling book)\b/i;

export function isCleanEnglishBook(book) {
  if (!book || typeof book.title !== "string") return false;
  if (BLOCKED_BOOK_IDS.has(String(book.id || "").toLowerCase())) return false;
  const title = book.title.trim();
  if (title.length < 2 || title.length > 130) return false;

  // Enforce strictly English-only language metadata (reject multilingual or non-English)
  if (Array.isArray(book.languages) && book.languages.length > 0) {
    const normalizedLangs = book.languages
      .map((l) => String(l || "").toLowerCase().trim())
      .filter(Boolean);
    if (normalizedLangs.length === 0) return false;
    const allEnglish = normalizedLangs.every(
      (l) => l === "en" || l === "eng" || l === "english"
    );
    if (!allEnglish) return false;
  }

  // Reject non-Latin scripts in title or author
  if (NON_LATIN_SCRIPT_REGEX.test(title)) return false;

  // Reject dictionaries, romanized texts, multilingual readers, and archival bureaucracy
  if (EXCLUDED_BOOK_PATTERNS.test(title)) return false;

  if (Array.isArray(book.subjects)) {
    const subjectText = book.subjects.join(" ");
    if (
      /\b(dictionaries|polyglot|bilingual|glossaries|vocabularies|romanized|urdu|hindi|sanskrit|esperanto|bibliographies|catalogs|directories|annual reports|periodicals)\b/i.test(
        subjectText
      )
    ) {
      return false;
    }
  }

  // Reject garbled catalog-code titles dominated by digits/punctuation
  const letters = (title.match(/[a-zA-Z]/g) || []).length;
  if (letters < 2 || letters / title.length < 0.45) return false;

  return true;
}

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

export function formatAuthors(authors) {
  if (!authors || authors.length === 0) {
    return "Classic Author";
  }
  return (
    authors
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
      .join(", ") || "Classic Author"
  );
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
    urls.push(
      `https://archive.org/services/img/${encodeURIComponent(parsedKey.iaId)}`
    );
  }

  return Array.from(new Set(urls));
}

export function getCoverUrl(book) {
  const candidates = buildCoverCandidates(
    book?.formats?.["image/jpeg"] || "",
    book?.id
  );
  return candidates[0] || "";
}

export function getEpubProxyUrl(bookOrId) {
  const rawId =
    typeof bookOrId === "object" && bookOrId !== null ? bookOrId.id : bookOrId;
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
    return "Archive";
  }
  return "Gutenberg";
}

export function sanitizeRedirectPath(rawPath) {
  if (typeof rawPath !== "string") return "/";
  const trimmed = rawPath.trim();
  if (
    !trimmed ||
    trimmed.length > 512 ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(trimmed)
  ) {
    return "/";
  }
  try {
    const parsed = new URL(trimmed, "https://libriya.local");
    if (
      parsed.origin !== "https://libriya.local" ||
      !parsed.pathname.startsWith("/") ||
      parsed.pathname.startsWith("//")
    ) {
      return "/";
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/";
  }
}
