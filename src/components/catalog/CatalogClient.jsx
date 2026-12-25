"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, BookOpen, RefreshCw, SlidersHorizontal } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BookCard from "@/components/BookCard";
import BookOfTheDayHero from "@/components/catalog/BookOfTheDayHero";
import ContinueReadingSection from "@/components/catalog/ContinueReadingSection";
import CategoryTabs from "@/components/catalog/CategoryTabs";
import BookDetailSheet from "@/components/catalog/BookDetailSheet";
import PaginationBar from "@/components/catalog/PaginationBar";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { useCatalog } from "@/hooks/useCatalog";
import { CATALOG_SOURCES, getBookOfTheDay } from "@/lib/bookUtils";

const LANGUAGE_OPTIONS = [
  { value: "", label: "All Languages" },
  { value: "en", label: "English" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "es", label: "Spanish" },
];

const SORT_OPTIONS = [
  { value: "popular", label: "Most Popular" },
  { value: "descending", label: "Newest Additions" },
  { value: "ascending", label: "Classic ID Order" },
];

function CatalogContent({ initialCatalog }) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const search = searchParams.get("search") || "";
  const topic = searchParams.get("topic") || "";
  const languages = searchParams.get("languages") || "";
  const sort = searchParams.get("sort") || "popular";
  const source = searchParams.get("source") || "all";
  const rawPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const [selectedBook, setSelectedBook] = useState(null);

  const bookOfTheDay = useMemo(() => getBookOfTheDay(), []);
  const { books, totalCount, loading, error, hasNext, hasPrev, retry } =
    useCatalog(page, search, topic, initialCatalog, languages, sort, source);

  const showHero =
    !search &&
    !topic &&
    !languages &&
    sort === "popular" &&
    source === "all" &&
    page === 1;

  const updateQuery = (overrides) => {
    const next = {
      search,
      topic,
      languages,
      sort,
      source,
      page: 1,
      ...overrides,
    };
    const params = new URLSearchParams();
    if (next.search) params.set("search", next.search);
    else if (next.topic) params.set("topic", next.topic);
    if (next.languages) params.set("languages", next.languages);
    if (next.sort && next.sort !== "popular") params.set("sort", next.sort);
    if (next.source && next.source !== "all") params.set("source", next.source);
    if (next.page > 1) params.set("page", String(next.page));

    const qs = params.toString();
    router.push(qs ? `/?${qs}` : "/");
  };

  const handlePageChange = (nextPage) => {
    updateQuery({ page: nextPage });
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const headingText = search
    ? `Search Results for "${search}"`
    : topic
    ? `${topic.charAt(0).toUpperCase() + topic.slice(1)} Classics`
    : "Popular Public Domain Classics";

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
      <Header />

      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-7"
      >
        {showHero && <BookOfTheDayHero book={bookOfTheDay} />}
        {showHero && <ContinueReadingSection />}

        {/* Section Header + Category Pills + Language/Sort Filters */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              {showHero ? (
                <h2 className="font-serif text-2xl font-bold tracking-tight text-[var(--color-ink)]">
                  {headingText}
                </h2>
              ) : (
                <h1 className="font-serif text-2xl font-bold tracking-tight text-[var(--color-ink)]">
                  {headingText}
                </h1>
              )}
              {!loading && !error && totalCount > 0 && (
                <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                  {totalCount.toLocaleString()} free editions available to read
                </p>
              )}
            </div>

            {/* Compact Source, Language & Sort Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface)] px-3 py-1.5 text-xs">
                <SlidersHorizontal
                  className="h-3.5 w-3.5 text-[var(--color-accent-gold)]"
                  aria-hidden="true"
                />
                <label htmlFor="catalog-source" className="sr-only">
                  Library Source
                </label>
                <select
                  id="catalog-source"
                  value={source}
                  onChange={(e) => updateQuery({ source: e.target.value })}
                  className="bg-transparent font-semibold text-[var(--color-ink)] focus:outline-none"
                >
                  {CATALOG_SOURCES.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex items-center rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface)] px-3 py-1.5 text-xs">
                <label htmlFor="catalog-language" className="sr-only">
                  Language
                </label>
                <select
                  id="catalog-language"
                  value={languages}
                  onChange={(e) => updateQuery({ languages: e.target.value })}
                  className="bg-transparent font-semibold text-[var(--color-ink)] focus:outline-none"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.value || "all"} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex items-center rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface)] px-3 py-1.5 text-xs">
                <label htmlFor="catalog-sort" className="sr-only">
                  Sort books
                </label>
                <select
                  id="catalog-sort"
                  value={sort}
                  onChange={(e) => updateQuery({ sort: e.target.value })}
                  className="bg-transparent font-semibold text-[var(--color-ink)] focus:outline-none"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {!search && (
            <CategoryTabs
              activeTopic={topic}
              onSelectTopic={(nextTopic) => updateQuery({ topic: nextTopic })}
            />
          )}
        </div>

        {/* Skeleton Loading Grid */}
        {loading && (
          <div
            aria-label="Loading books"
            className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-6 md:grid-cols-4 lg:grid-cols-5"
          >
            {Array.from({ length: 15 }).map((_, idx) => (
              <div
                key={idx}
                className="animate-pulse space-y-3 rounded-2xl border border-[var(--color-outline-variant)] bg-[var(--color-surface)] p-3"
              >
                <div className="aspect-[2/3] w-full rounded-xl bg-[var(--color-paper-container)]" />
                <div className="h-4 w-3/4 rounded bg-[var(--color-paper-container)]" />
                <div className="h-3 w-1/2 rounded bg-[var(--color-paper-container)]" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div
            role="alert"
            className="my-12 flex flex-col items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 p-8 text-center"
          >
            <AlertCircle
              className="mb-3 h-10 w-10 text-red-500"
              aria-hidden="true"
            />
            <h3 className="text-base font-semibold text-[var(--color-ink)]">
              Failed to Load Catalog
            </h3>
            <p className="mt-1 max-w-md text-xs text-[var(--color-ink-muted)]">
              {error}
            </p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Try Again</span>
            </button>
          </div>
        )}

        {/* Empty Results State */}
        {!loading && !error && books.length === 0 && (
          <div className="my-16 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--color-outline-soft)] bg-[var(--color-surface)] p-12 text-center">
            <BookOpen
              className="mb-3 h-12 w-12 text-[var(--color-ink-muted)] opacity-40"
              aria-hidden="true"
            />
            <h3 className="font-serif text-lg font-bold text-[var(--color-ink)]">
              No Books Found
            </h3>
            <p className="mt-1 max-w-sm text-xs text-[var(--color-ink-muted)]">
              We couldn&rsquo;t find any public domain ebooks matching your
              search or filter criteria.
            </p>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="mt-4 rounded-xl bg-[var(--color-primary-container)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              Clear Search &amp; Filters
            </button>
          </div>
        )}

        {/* Responsive Book Grid */}
        {!loading && !error && books.length > 0 && (
          <>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-6 md:grid-cols-4 lg:grid-cols-5">
              {books.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  onSelectDetails={setSelectedBook}
                />
              ))}
            </div>

            <PaginationBar
              page={page}
              hasPrev={hasPrev}
              hasNext={hasNext}
              totalCount={totalCount}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </main>

      <Footer />

      {/* Book Quick-Details Preview Bottom Sheet */}
      <BookDetailSheet
        book={selectedBook}
        onClose={() => setSelectedBook(null)}
      />
    </div>
  );
}

export default function CatalogClient({ initialCatalog }) {
  return (
    <ErrorBoundary fallbackTitle="Catalog Error">
      <Suspense
        fallback={
          <div className="p-8 text-center font-sans text-sm text-[var(--color-ink-muted)]">
            Loading catalog...
          </div>
        }
      >
        <CatalogContent initialCatalog={initialCatalog} />
      </Suspense>
    </ErrorBoundary>
  );
}
