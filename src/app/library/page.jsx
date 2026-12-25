"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bookmark, BookOpen, CheckCircle2, Lock, LogIn, Search } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BookCard from "@/components/BookCard";
import BookDetailSheet from "@/components/catalog/BookDetailSheet";
import PaginationBar from "@/components/catalog/PaginationBar";
import ReadingStatsCard from "@/components/library/ReadingStatsCard";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { useAuth } from "@/context/AuthContext";
import { useLibrary } from "@/context/LibraryContext";
import {
  CATALOG_PAGE_SIZE,
  formatAuthors,
  getCoverUrl,
  isCleanEnglishBook,
} from "@/lib/bookUtils";
import { MAX_CURRENTLY_READING } from "@/lib/storage";

function ShelfContent() {
  const { user, loading: authLoading, openAuthModal } = useAuth();
  const {
    favorites,
    progressMap,
    loading: libraryLoading,
  } = useLibrary();

  const [activeTab, setActiveTab] = useState("reading");
  const [filterQuery, setFilterQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selectedBook, setSelectedBook] = useState(null);
  const [metaState, setMetaState] = useState({ idsKey: "", map: {} });

  // Fetch metadata for legacy numeric progress entries lacking title snapshots
  const missingMetaIds = useMemo(
    () =>
      user
        ? Object.values(progressMap)
            .filter((p) => p && /^\d+$/.test(String(p.book_id)) && !p.title)
            .map((p) => Number(p.book_id))
            .sort((a, b) => a - b)
        : [],
    [user, progressMap]
  );

  const missingIdsKey = missingMetaIds.join(",");

  useEffect(() => {
    if (!missingIdsKey) return;
    const controller = new AbortController();

    fetch(`/api/catalog?ids=${encodeURIComponent(missingIdsKey)}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (res.ok) return res.json();
        return fetch(
          `https://gutendex.com/books/?ids=${encodeURIComponent(missingIdsKey)}`,
          { signal: controller.signal }
        ).then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        });
      })
      .then((data) => {
        const nextMap = {};
        for (const book of data.results || []) {
          nextMap[String(book.id)] = book;
        }
        setMetaState({ idsKey: missingIdsKey, map: nextMap });
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setMetaState({ idsKey: missingIdsKey, map: {} });
      });

    return () => controller.abort();
  }, [missingIdsKey]);

  const bookMetadataMap = metaState.map;
  const metaLoading = Boolean(
    missingIdsKey && metaState.idsKey !== missingIdsKey
  );

  // Build Currently Reading (capped at 4x2 = 8), Bookmarked, & Finished lists
  const { readingBooks, bookmarkedBooks, finishedBooks } = useMemo(() => {
    if (!user) {
      return { readingBooks: [], bookmarkedBooks: [], finishedBooks: [] };
    }

    const reading = [];
    const finished = [];

    for (const prog of Object.values(progressMap || {})) {
      if (!prog || !prog.book_id) continue;
      const id = String(prog.book_id);
      const meta = bookMetadataMap[id];
      const savedMatch = favorites.find((f) => String(f.book_id) === id);
      const title =
        prog.title || meta?.title || savedMatch?.title || `Book #${id}`;

      if (!isCleanEnglishBook({ id, title, languages: ["en"] })) continue;

      const coverUrl =
        prog.cover_url ||
        (meta ? getCoverUrl(meta) : "") ||
        savedMatch?.cover_url ||
        "";
      const authorStr =
        prog.author ||
        (meta ? formatAuthors(meta.authors) : "") ||
        savedMatch?.author ||
        "Classic Author";
      const isFinished =
        Boolean(prog.finished) || (prog.progress_percent || 0) >= 95;

      const bookObj = {
        id,
        title,
        authors: meta?.authors?.length ? meta.authors : [{ name: authorStr }],
        subjects: meta?.subjects || [],
        bookshelves: meta?.bookshelves || [],
        formats: coverUrl ? { "image/jpeg": coverUrl } : {},
        _sortDate: prog.updated_at || "",
      };

      if (isFinished) {
        finished.push(bookObj);
      } else {
        reading.push(bookObj);
      }
    }

    reading.sort((a, b) => (b._sortDate || "").localeCompare(a._sortDate || ""));
    finished.sort((a, b) => (b._sortDate || "").localeCompare(a._sortDate || ""));

    const bookmarked = [];
    const seenBookmarked = new Set();
    for (const fav of favorites || []) {
      if (!fav || !fav.book_id) continue;
      const id = String(fav.book_id);
      if (seenBookmarked.has(id)) continue;
      const meta = bookMetadataMap[id];
      const progMatch = progressMap?.[id];
      const title =
        fav.title || meta?.title || progMatch?.title || `Book #${id}`;

      if (!isCleanEnglishBook({ id, title, languages: ["en"] })) continue;

      seenBookmarked.add(id);
      const coverUrl =
        fav.cover_url ||
        (meta ? getCoverUrl(meta) : "") ||
        progMatch?.cover_url ||
        "";
      const authorStr =
        fav.author ||
        (meta ? formatAuthors(meta.authors) : "") ||
        progMatch?.author ||
        "Classic Author";

      bookmarked.push({
        id,
        title,
        authors: meta?.authors?.length ? meta.authors : [{ name: authorStr }],
        subjects: meta?.subjects || [],
        bookshelves: meta?.bookshelves || [],
        formats: coverUrl ? { "image/jpeg": coverUrl } : {},
        _sortDate: fav.created_at || "",
      });
    }

    bookmarked.sort((a, b) =>
      (b._sortDate || "").localeCompare(a._sortDate || "")
    );

    return {
      readingBooks: reading.slice(0, MAX_CURRENTLY_READING),
      bookmarkedBooks: bookmarked,
      finishedBooks: finished,
    };
  }, [user, progressMap, favorites, bookMetadataMap]);

  const activeList =
    activeTab === "bookmarked"
      ? bookmarkedBooks
      : activeTab === "finished"
      ? finishedBooks
      : readingBooks;

  const q = filterQuery.trim().toLowerCase();
  const filteredBooks = useMemo(() => {
    if (!q) return activeList;
    return activeList.filter((book) => {
      const titleMatch = (book.title || "").toLowerCase().includes(q);
      const authorMatch = formatAuthors(book.authors).toLowerCase().includes(q);
      return titleMatch || authorMatch;
    });
  }, [activeList, q]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredBooks.length / CATALOG_PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const paginatedBooks = filteredBooks.slice(
    (safePage - 1) * CATALOG_PAGE_SIZE,
    safePage * CATALOG_PAGE_SIZE
  );

  const isLoading = authLoading || libraryLoading || metaLoading;

  const tabs = [
    {
      id: "reading",
      label: "Currently Reading",
      badge: `${readingBooks.length}/${MAX_CURRENTLY_READING}`,
    },
    {
      id: "bookmarked",
      label: "Bookmarked",
      badge: String(bookmarkedBooks.length),
    },
    {
      id: "finished",
      label: "Finished",
      badge: String(finishedBooks.length),
    },
  ];

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setPage(1);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
      <Header />

      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-6 sm:space-y-10 sm:px-6 sm:py-10 lg:px-10"
      >
        {/* Editorial "My Shelf" Sanctuary Banner */}
        <section className="overflow-hidden rounded-xl border border-[var(--color-outline-variant)] bg-[var(--color-paper-container-low)]">
          <div className="h-1 w-full bg-[var(--color-accent-gold)]" />
          <div className="flex flex-col justify-between gap-6 p-5 sm:gap-8 sm:p-8 lg:flex-row lg:items-center lg:p-10">
            {/* Left: Serene Editorial Heading */}
            <div className="max-w-md space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-accent-gold)]">
                <span
                  aria-hidden="true"
                  className="h-px w-4 bg-[var(--color-accent-gold)]"
                />
                <span>Personal Reading Desk</span>
              </div>
              <h1 className="font-serif text-3xl font-semibold tracking-tight text-[var(--color-primary-scholarly)] sm:text-5xl">
                My Shelf
              </h1>
              <p className="text-sm leading-relaxed text-[var(--color-ink-muted)] sm:text-base">
                {user
                  ? `Signed in as @${user.username} — organize what you are currently reading, bookmarked for later, and finished.`
                  : "Sign in to access your Currently Reading, Bookmarked, and Finished books."}
              </p>
            </div>

            {/* Center-Right: Circular Reading Goal Ring (shown when signed in) */}
            {user && <ReadingStatsCard finishedCount={finishedBooks.length} />}
          </div>
        </section>

        {/* Signed-out Gate: Currently Reading & Finished require Sign In */}
        {!authLoading && !user ? (
          <section
            aria-label="Sign in required for My Shelf"
            className="mx-auto my-8 max-w-lg rounded-xl border border-[var(--color-outline-variant)] bg-[var(--color-surface)] p-8 text-center shadow-2xs sm:p-10"
          >
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-paper-container)] text-[var(--color-accent-gold)]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[var(--color-primary-scholarly)]">
              Sign In to Open Your Shelf
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[var(--color-ink-muted)]">
              <strong>Currently Reading</strong>, <strong>Bookmarked</strong>,{" "}
              <strong>Finished</strong>, and your daily reading goal are
              available once you sign in to your Libriya account.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--color-primary-container)] px-5 text-sm font-semibold text-white transition-all hover:bg-[var(--color-primary-hover)] active:scale-95"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => openAuthModal("register")}
                className="h-10 rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] px-5 text-sm font-semibold text-[var(--color-primary-scholarly)] transition-all hover:bg-[var(--color-paper-container)] active:scale-95"
              >
                Create Account
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Clean 3-Tab Shelf Filter Bar: Currently Reading, Bookmarked & Finished */}
            <section
              aria-label="Filter your shelf"
              className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-center sm:border-b sm:border-[var(--color-outline-variant)] sm:pb-3"
            >
              <div
                role="tablist"
                aria-label="Shelf views"
                className="no-scrollbar flex items-center gap-5 overflow-x-auto border-b border-[var(--color-outline-variant)] sm:gap-6 sm:overflow-visible sm:border-b-0"
              >
                {tabs.map((tab) => {
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      id={`tab-${tab.id}`}
                      aria-selected={selected}
                      aria-controls={`panel-${tab.id}`}
                      type="button"
                      onClick={() => handleSelectTab(tab.id)}
                      className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 pt-1 text-sm transition-colors sm:-mb-[13px] sm:pb-3 ${
                        selected
                          ? "border-[var(--color-accent-gold)] font-semibold text-[var(--color-primary-scholarly)]"
                          : "border-transparent font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-primary-scholarly)]"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className="ml-1.5 text-xs font-normal text-[var(--color-ink-muted)]">
                        ({tab.badge})
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={filterQuery}
                  onChange={(e) => {
                    setFilterQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search your shelf..."
                  aria-label="Search books on your shelf"
                  className="h-10 w-full rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] pl-9 pr-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/75 focus:border-[var(--color-accent-gold)] focus:outline-none sm:h-9"
                />
              </div>
            </section>

            {/* Consistent 4-Column × 2-Row Shelf Grid */}
            <section
              role="tabpanel"
              id={`panel-${activeTab}`}
              aria-labelledby={`tab-${activeTab}`}
              aria-label="Books on your shelf"
            >
              {isLoading ? (
                <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-9 md:grid-cols-4 lg:gap-x-7 lg:gap-y-10">
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <div key={idx} className="animate-pulse space-y-2.5">
                      <div className="aspect-[2/3] w-full rounded-l-sm rounded-r-lg bg-[var(--color-paper-container)]" />
                      <div className="h-4 w-4/5 rounded bg-[var(--color-paper-container)]" />
                      <div className="h-3 w-1/2 rounded bg-[var(--color-paper-container)]" />
                    </div>
                  ))}
                </div>
              ) : paginatedBooks.length === 0 ? (
                <div className="my-12 rounded-xl border border-dashed border-[var(--color-outline-soft)] bg-[var(--color-paper-container-low)] p-12 text-center">
                  {activeTab === "finished" ? (
                    <CheckCircle2
                      className="mx-auto mb-3 h-10 w-10 text-[var(--color-ink-muted)] opacity-50"
                      aria-hidden="true"
                    />
                  ) : activeTab === "bookmarked" ? (
                    <Bookmark
                      className="mx-auto mb-3 h-10 w-10 text-[var(--color-ink-muted)] opacity-50"
                      aria-hidden="true"
                    />
                  ) : (
                    <BookOpen
                      className="mx-auto mb-3 h-10 w-10 text-[var(--color-ink-muted)] opacity-50"
                      aria-hidden="true"
                    />
                  )}
                  <h2 className="font-serif text-xl font-semibold text-[var(--color-primary-scholarly)]">
                    {q
                      ? "No books match your search"
                      : activeTab === "finished"
                      ? "No finished books yet"
                      : activeTab === "bookmarked"
                      ? "No bookmarked books yet"
                      : "No books currently in progress"}
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-sm text-sm text-[var(--color-ink-muted)]">
                    {q
                      ? "Try clearing your search or switching tabs."
                      : activeTab === "finished"
                      ? "Mark books finished inside the reader or book details to see completed titles here."
                      : activeTab === "bookmarked"
                      ? "Tap the bookmark icon on any book cover in Discover to save titles here for later."
                      : "Open any book from Discover to start reading — up to 8 recent titles are kept here automatically."}
                  </p>
                  {!q && (
                    <Link
                      href="/"
                      className="mt-5 inline-flex h-10 items-center rounded-lg bg-[var(--color-primary-container)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)]"
                    >
                      Explore Discover
                    </Link>
                  )}
                </div>
              ) : (
                <>
                  {activeTab === "reading" && !q && (
                    <p className="mb-5 text-xs text-[var(--color-ink-muted)]">
                      Holds your {MAX_CURRENTLY_READING} most recent active
                      reads. Older unfinished titles are automatically retired
                      when you start a new book.
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-9 md:grid-cols-4 lg:gap-x-7 lg:gap-y-10">
                    {paginatedBooks.map((book) => (
                      <BookCard
                        key={book.id}
                        book={book}
                        onSelectDetails={setSelectedBook}
                        showProgressBar={activeTab === "reading"}
                      />
                    ))}
                  </div>

                  {filteredBooks.length > CATALOG_PAGE_SIZE && (
                    <PaginationBar
                      page={safePage}
                      hasPrev={safePage > 1}
                      hasNext={safePage < totalPages}
                      totalCount={filteredBooks.length}
                      onPageChange={(nextPage) => {
                        setPage(nextPage);
                        if (typeof window !== "undefined") {
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }
                      }}
                    />
                  )}
                </>
              )}
            </section>
          </>
        )}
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

export default function LibraryPage() {
  return (
    <ErrorBoundary fallbackTitle="My Shelf Error">
      <Suspense
        fallback={
          <div className="p-10 text-center font-sans text-sm text-[var(--color-ink-muted)]">
            Opening your shelf...
          </div>
        }
      >
        <ShelfContent />
      </Suspense>
    </ErrorBoundary>
  );
}
