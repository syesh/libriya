import { NextResponse } from "next/server";
import {
  fetchMultiSourceCatalog,
  fetchUnifiedBook,
} from "@/lib/server/bookSources";
import { fetchGutendexCatalog } from "@/lib/server/gutendex";
import {
  checkRateLimit,
  rateLimitExceededResponse,
} from "@/lib/server/rateLimit";
import { FALLBACK_CLASSICS, queryFallbackCatalog } from "@/lib/fallbackCatalog";
import { CATALOG_PAGE_SIZE, isValidBookId, isValidBookKey } from "@/lib/bookUtils";

export const runtime = "nodejs";
export const maxDuration = 20;

const CACHE_HEADERS = {
  "Cache-Control":
    "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
};

const VALID_SOURCES = ["all", "gutenberg", "archive", "openlibrary"];
const VALID_SORTS = ["popular", "ascending", "descending"];
const TOPIC_REGEX = /^[a-zA-Z0-9 _-]{0,64}$/;

export async function GET(request) {
  const rl = checkRateLimit(request, {
    scope: "catalog",
    limit: 90,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.retryAfterSec);
  }

  const { searchParams } = request.nextUrl;

  const singleIdParam = searchParams.get("id");
  if (singleIdParam) {
    if (!isValidBookKey(singleIdParam)) {
      return NextResponse.json(
        { error: "Invalid book ID." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }
    try {
      const book = await fetchUnifiedBook(singleIdParam);
      return NextResponse.json(book, { headers: CACHE_HEADERS });
    } catch {
      const fallback = FALLBACK_CLASSICS.find(
        (b) => String(b.id) === String(singleIdParam)
      );
      if (fallback) {
        return NextResponse.json(fallback, { headers: CACHE_HEADERS });
      }
      return NextResponse.json(
        { error: "Failed to load requested book." },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  const idsParam = searchParams.get("ids") || "";
  if (idsParam) {
    const cleanNumericIds = idsParam
      .split(",")
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => isValidBookId(n))
      .slice(0, 50);

    if (cleanNumericIds.length === 0) {
      return NextResponse.json({
        count: 0,
        next: null,
        previous: null,
        results: [],
      });
    }

    try {
      const data = await fetchGutendexCatalog({
        ids: cleanNumericIds.join(","),
      });
      return NextResponse.json(data, { headers: CACHE_HEADERS });
    } catch {
      const matched = FALLBACK_CLASSICS.filter((b) =>
        cleanNumericIds.includes(b.id)
      );
      return NextResponse.json(
        { count: matched.length, next: null, previous: null, results: matched },
        { headers: CACHE_HEADERS }
      );
    }
  }

  const rawPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const page =
    Number.isFinite(rawPage) && rawPage > 0 && rawPage <= 5000 ? rawPage : 1;
  const search = (searchParams.get("search") || "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .slice(0, 200);
  const rawTopic = (searchParams.get("topic") || "").trim().slice(0, 64);
  const topic = TOPIC_REGEX.test(rawTopic) ? rawTopic : "";
  const rawSort = (searchParams.get("sort") || "popular").toLowerCase();
  const sort = VALID_SORTS.includes(rawSort) ? rawSort : "popular";
  const rawSource = (searchParams.get("source") || "all").toLowerCase();
  const source = VALID_SOURCES.includes(rawSource) ? rawSource : "all";

  try {
    const data = await fetchMultiSourceCatalog({
      page,
      search,
      topic,
      sort,
      source,
      pageSize: CATALOG_PAGE_SIZE,
    });
    return NextResponse.json(data, { headers: CACHE_HEADERS });
  } catch {
    const fallbackAll = queryFallbackCatalog({ search, topic, languages: "en", sort });
    const start = (page - 1) * CATALOG_PAGE_SIZE;
    const slice = (fallbackAll.results || []).slice(
      start,
      start + CATALOG_PAGE_SIZE
    );
    return NextResponse.json(
      {
        count: fallbackAll.count,
        pageSize: CATALOG_PAGE_SIZE,
        next: start + CATALOG_PAGE_SIZE < fallbackAll.count ? `page=${page + 1}` : null,
        previous: page > 1 ? `page=${page - 1}` : null,
        results: slice,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=60",
          "X-Catalog-Source": "fallback",
        },
      }
    );
  }
}
