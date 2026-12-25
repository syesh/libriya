import { NextResponse } from "next/server";
import { fetchGutendexBook, fetchGutendexCatalog } from "@/lib/server/gutendex";
import { FALLBACK_CLASSICS, queryFallbackCatalog } from "@/lib/fallbackCatalog";
import { isValidBookId } from "@/lib/bookUtils";

export const runtime = "nodejs";
export const maxDuration = 20;

const CACHE_HEADERS = {
  "Cache-Control":
    "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
};

export async function GET(request) {
  const { searchParams } = request.nextUrl;

  const singleIdParam = searchParams.get("id");
  if (singleIdParam) {
    const bookId = Number.parseInt(singleIdParam, 10);
    if (!isValidBookId(bookId)) {
      return NextResponse.json({ error: "Invalid book ID." }, { status: 400 });
    }
    try {
      const book = await fetchGutendexBook(bookId);
      return NextResponse.json(book, { headers: CACHE_HEADERS });
    } catch {
      const fallback = FALLBACK_CLASSICS.find((b) => b.id === bookId);
      if (fallback) {
        return NextResponse.json(fallback, { headers: CACHE_HEADERS });
      }
      return NextResponse.json(
        { error: `Failed to load book #${bookId}.` },
        { status: 502 }
      );
    }
  }

  const idsParam = searchParams.get("ids") || "";
  if (idsParam) {
    const cleanIds = idsParam
      .split(",")
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => isValidBookId(n))
      .slice(0, 50);

    if (cleanIds.length === 0) {
      return NextResponse.json({
        count: 0,
        next: null,
        previous: null,
        results: [],
      });
    }

    try {
      const data = await fetchGutendexCatalog({ ids: cleanIds.join(",") });
      return NextResponse.json(data, { headers: CACHE_HEADERS });
    } catch {
      const matched = FALLBACK_CLASSICS.filter((b) => cleanIds.includes(b.id));
      return NextResponse.json(
        { count: matched.length, next: null, previous: null, results: matched },
        { headers: CACHE_HEADERS }
      );
    }
  }

  const rawPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const page =
    Number.isFinite(rawPage) && rawPage > 0 && rawPage <= 5000 ? rawPage : 1;
  const search = (searchParams.get("search") || "").slice(0, 200);
  const topic = (searchParams.get("topic") || "").slice(0, 64);
  const languages = (searchParams.get("languages") || "").slice(0, 16);
  const sort = (searchParams.get("sort") || "popular").slice(0, 16);

  try {
    const data = await fetchGutendexCatalog({
      page,
      search,
      topic,
      languages,
      sort,
    });
    return NextResponse.json(data, { headers: CACHE_HEADERS });
  } catch {
    // Never return 502 to the catalog UI — fall back gracefully
    const fallbackData = queryFallbackCatalog({ search, topic, languages, sort });
    return NextResponse.json(fallbackData, {
      headers: {
        "Cache-Control": "public, max-age=60",
        "X-Catalog-Source": "fallback",
      },
    });
  }
}
