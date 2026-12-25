"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, BookOpen, RefreshCw, X } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BookCard from "@/components/BookCard";
import BookOfTheDayHero from "@/components/catalog/BookOfTheDayHero";
import ContinueReadingSection from "@/components/catalog/ContinueReadingSection";
import BookDetailSheet from "@/components/catalog/BookDetailSheet";
import PaginationBar from "@/components/catalog/PaginationBar";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { useCatalog } from "@/hooks/useCatalog";
import {
  CATALOG_CATEGORIES,
  CATALOG_SOURCES,
  getBookOfTheDay,
} from "@/lib/bookUtils";

const VIEW_TABS = [
  { value: "popular", label: "Most Popular" },
  { value: "descending", label: "Newest Additions" },
  { value: "ascending", label: "Classic Order" },
];

function CatalogContent({ initialCatalog }) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const search = searchParams.get("search") || "";
  const topic = searchParams.get("topic") || "";
  const sort = searchParams.get("sort") || "popular";
  const source = searchParams.get("source") || "all";
  const rawPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const [selectedBook, setSelectedBook] = useState(null);

  const bookOfTheDay = useMemo(() => getBookOfTheDay(), []);
  const { books, totalCount, loading, error, hasNext, hasPrev, retry } =
    useCatalog(page, search, topic, initialCatalog, sort, source);

  const updateQuery = (overrides, { scrollToShelf = false } = {}) => {
    const next = {
      search,
      topic,
      sort,
      source,
      page: 1,
      ...overrides,
    };
    const params = new URLSearchParams();
    if (next.search) params.set("search", next.search);
    else if (next.topic) params.set("topic", next.topic);
    if (next.sort && next.sort !== "popular") params.set("sort", next.sort);
    if (next.source && next.source !== "all") params.set("source", next.source);
    if (next.page > 1) params.set("page", String(next.page));

    const qs = params.toString();
    router.push(qs ? `/?${qs}` : "/", { scroll: false });

    if (scrollToShelf && typeof window !== "undefined") {
      requestAnimationFrame(() => {
        document
          .getElementById("catalog-shelf")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  };

  const handlePageChange = (nextPage) => {
    updateQuery({ page: nextPage }, { scrollToShelf: true });
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
      <Header />

      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-10"
      >
        {/* Section 1: Persistent Book of the Day Spread */}
        <BookOfTheDayHero book={bookOfTheDay} />

        {/* Section 2: Compact 2-Book Resume Strip (Signed-in readers only) */}
        <ContinueReadingSection />

        {/* Section 3: Most Popular / Newest Additions / Classic Order Shelf (4×2 Grid) */}
        <section
          id="catalog-shelf"
          aria-label="Catalog Shelf"
          className="scroll-mt-20 space-y-7"
        >
          {/* Architectural Underline Header Row */}
          <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-center sm:border-b sm:border-[var(--color-outline-variant)] sm:pb-3">
            <div className="flex flex-wrap items-center gap-5 sm:gap-7">
              {search ? (
                <div className="flex items-center gap-3 pb-1">
                  <h2 className="font-serif text-xl font-semibold text-[var(--color-primary-scholarly)] sm:text-2xl">
                    Results for &ldquo;{search}&rdquo;
                  </h2>
                  <button
                    type="button"
                    onClick={() => updateQuery({ search: "" })}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-primary-scholarly)]"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                    Clear
                  </button>
                </div>
              ) : (
                <div
                  role="tablist"
                  aria-label="Catalog ordering"
                  className="no-scrollbar flex w-full items-center gap-5 overflow-x-auto border-b border-[var(--color-outline-variant)] sm:w-auto sm:gap-6 sm:overflow-visible sm:border-b-0"
                >
                  {VIEW_TABS.map((tab) => {
                    const active = sort === tab.value;
                    return (
                      <button
                        key={tab.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => updateQuery({ sort: tab.value })}
                        className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 pt-1 text-sm transition-colors sm:-mb-[13px] sm:pb-3 ${
                          active
                            ? "border-[var(--color-accent-gold)] font-semibold text-[var(--color-primary-scholarly)]"
                            : "border-transparent font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-primary-scholarly)]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid w-full grid-cols-2 gap-2.5 text-xs sm:flex sm:w-auto sm:flex-wrap sm:items-center">
              <label htmlFor="catalog-genre" className="sr-only">
                Filter by genre
              </label>
              <select
                id="catalog-genre"
                value={topic}
                onChange={(e) =>
                  updateQuery({ search: "", topic: e.target.value })
                }
                className="h-10 w-full cursor-pointer rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] px-3 text-xs font-medium text-[var(--color-ink-muted)] transition-colors focus:border-[var(--color-primary-scholarly)] focus:outline-none sm:h-9 sm:w-auto sm:rounded-md sm:pl-2.5 sm:pr-6"
              >
                {CATALOG_CATEGORIES.map((cat) => (
                  <option
                    key={cat.id}
                    value={cat.topic}
                    className="bg-[var(--color-surface)] text-[var(--color-ink)]"
                  >
                    {cat.topic === "" ? "All Genres" : cat.label}
                  </option>
                ))}
              </select>

              <label htmlFor="catalog-source" className="sr-only">
                Library collection
              </label>
              <select
                id="catalog-source"
                value={source}
                onChange={(e) => updateQuery({ source: e.target.value })}
                className="h-10 w-full cursor-pointer rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] px-3 text-xs font-medium text-[var(--color-ink-muted)] transition-colors focus:border-[var(--color-primary-scholarly)] focus:outline-none sm:h-9 sm:w-auto sm:rounded-md sm:pl-2.5 sm:pr-6"
              >
                {CATALOG_SOURCES.map((opt) => (
                  <option
                    key={opt.id}
                    value={opt.id}
                    className="bg-[var(--color-surface)] text-[var(--color-ink)]"
                  >
                    {opt.shortLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 4×2 Gallery Skeleton Loading Grid */}
          {loading && (
            <div
              aria-label="Loading books"
              className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-9 md:grid-cols-4 lg:gap-x-7 lg:gap-y-10"
            >
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="animate-pulse space-y-2.5">
                  <div className="aspect-[2/3] w-full rounded-l-sm rounded-r-lg bg-[var(--color-paper-container)]" />
                  <div className="h-4 w-4/5 rounded bg-[var(--color-paper-container)]" />
                  <div className="h-3 w-1/2 rounded bg-[var(--color-paper-container)]" />
                </div>
              ))}
            </div>
          )}

          {/* Error State */}
          {error && !loading && (
            <div
              role="alert"
              className="my-12 flex flex-col items-center justify-center rounded-xl border border-red-500/25 bg-red-500/5 p-8 text-center"
            >
              <AlertCircle
                className="mb-3 h-9 w-9 text-red-600"
                aria-hidden="true"
              />
              <h3 className="font-serif text-lg font-semibold text-[var(--color-primary-scholarly)]">
                Unable to Load Catalog
              </h3>
              <p className="mt-1 max-w-md text-sm text-[var(--color-ink-muted)]">
                {error}
              </p>
              <button
                type="button"
                onClick={retry}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--color-primary-container)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] transition-colors"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Try Again</span>
              </button>
            </div>
          )}

          {/* Empty Results State */}
          {!loading && !error && books.length === 0 && (
            <div className="my-16 flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-outline-soft)] bg-[var(--color-paper-container-low)] p-12 text-center">
              <BookOpen
                className="mb-3 h-11 w-11 text-[var(--color-ink-muted)] opacity-50"
                aria-hidden="true"
              />
              <h3 className="font-serif text-xl font-semibold text-[var(--color-primary-scholarly)]">
                No Books Found
              </h3>
              <p className="mt-1.5 max-w-sm text-sm text-[var(--color-ink-muted)]">
                Try another title or author to explore the library.
              </p>
              <button
                type="button"
                onClick={() => router.push("/", { scroll: false })}
                className="mt-5 h-10 rounded-lg bg-[var(--color-primary-container)] px-5 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] transition-colors"
              >
                Return to All Books
              </button>
            </div>
          )}

          {/* Consistent 4-Column × 2-Row Book Grid */}
          {!loading && !error && books.length > 0 && (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-9 md:grid-cols-4 lg:gap-x-7 lg:gap-y-10">
                {books.slice(0, 8).map((book) => (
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
        </section>
      </main>

      <Footer />

      {/* Book Details Sheet */}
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
          <div className="p-10 text-center font-sans text-sm text-[var(--color-ink-muted)]">
            Opening the reading room...
          </div>
        }
      >
        <CatalogContent initialCatalog={initialCatalog} />
      </Suspense>
    </ErrorBoundary>
  );
}
