"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookOpen,
  BookmarkCheck,
  CheckCircle2,
  CloudCheck,
  Heart,
  LogIn,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BookCover from "@/components/ui/BookCover";
import ReadingStatsCard from "@/components/library/ReadingStatsCard";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { useAuth } from "@/context/AuthContext";
import { useLibrary } from "@/context/LibraryContext";
import { formatAuthors, getCoverUrl } from "@/lib/bookUtils";

function LibraryContent() {
  const { user, openAuthModal } = useAuth();
  const {
    favorites,
    progressMap,
    offlineBooks,
    loading: libraryLoading,
    toggleFavorite,
    setBookFinished,
    removeProgress,
    removeOfflineBook,
    getBookBookmarks,
  } = useLibrary();

  const [activeTab, setActiveTab] = useState("favorites");
  const [filterQuery, setFilterQuery] = useState("");
  const [metaState, setMetaState] = useState({ idsKey: "", map: {} });

  // Only fetch numeric Gutenberg metadata for legacy progress items missing a snapshot
  const missingMetaIds = useMemo(
    () =>
      Object.values(progressMap)
        .filter((p) => p && /^\d+$/.test(String(p.book_id)) && !p.title)
        .map((p) => Number(p.book_id))
        .sort((a, b) => a - b),
    [progressMap]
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
          nextMap[book.id] = book;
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

  const { readingItems, finishedItems } = useMemo(() => {
    const reading = [];
    const finished = [];

    for (const prog of Object.values(progressMap)) {
      if (!prog || !prog.book_id) continue;
      const bookId = String(prog.book_id);
      const meta = bookMetadataMap[bookId];
      const favMatch = favorites.find((f) => String(f.book_id) === bookId);
      const offMatch = offlineBooks.find((o) => String(o.bookId) === bookId);

      const item = {
        bookId,
        title:
          prog.title ||
          meta?.title ||
          favMatch?.title ||
          offMatch?.title ||
          `Book #${bookId}`,
        author:
          prog.author ||
          (meta ? formatAuthors(meta.authors) : "") ||
          favMatch?.author ||
          offMatch?.author ||
          "Public Domain Edition",
        coverUrl:
          prog.cover_url ||
          (meta ? getCoverUrl(meta) : "") ||
          favMatch?.cover_url ||
          offMatch?.coverUrl ||
          "",
        progressPercent: prog.progress_percent || 0,
        updatedAt: prog.updated_at || "",
      };

      if (prog.finished || item.progressPercent >= 95) {
        finished.push(item);
      } else {
        reading.push(item);
      }
    }

    reading.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    finished.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return { readingItems: reading, finishedItems: finished };
  }, [progressMap, bookMetadataMap, favorites, offlineBooks]);

  const q = filterQuery.trim().toLowerCase();
  const matchesQuery = (title, author) =>
    !q ||
    (title || "").toLowerCase().includes(q) ||
    (author || "").toLowerCase().includes(q);

  const filteredFavorites = favorites.filter((f) =>
    matchesQuery(f.title, f.author)
  );
  const filteredReading = readingItems.filter((i) =>
    matchesQuery(i.title, i.author)
  );
  const filteredFinished = finishedItems.filter((i) =>
    matchesQuery(i.title, i.author)
  );
  const filteredOffline = offlineBooks.filter((o) =>
    matchesQuery(o.title, o.author)
  );

  const isLoading =
    libraryLoading ||
    ((activeTab === "reading" || activeTab === "finished") && metaLoading);

  const tabs = [
    { id: "favorites", label: "Favorites", count: favorites.length, icon: Heart },
    { id: "reading", label: "Reading", count: readingItems.length, icon: BookOpen },
    { id: "finished", label: "Finished", count: finishedItems.length, icon: CheckCircle2 },
    { id: "offline", label: "Offline", count: offlineBooks.length, icon: CloudCheck },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
      <Header />

      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6"
      >
        {/* Page Header + Account Status */}
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-serif text-3xl font-bold tracking-tight text-[var(--color-ink)]">
              My Library
            </h1>
            <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
              {user
                ? `Signed in as @${user.username} · Your library, bookmarks, and reading goals are active.`
                : "Guest mode — saved in this browser. Sign in to keep a personal profile."}
            </p>
          </div>

          {!user && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-outline-variant)] bg-[var(--color-surface)] px-4 py-2 text-xs font-semibold text-[var(--color-ink)] hover:bg-[var(--color-paper-container-low)] transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => openAuthModal("register")}
                className="rounded-xl bg-[var(--color-primary-container)] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-90 transition-opacity"
              >
                Create Account
              </button>
            </div>
          )}
        </div>

        {/* Reading Goals, Streak & Stats */}
        <ReadingStatsCard finishedCount={finishedItems.length} />

        {/* Shelves Tablist + In-Library Filter */}
        <div className="mb-6 flex flex-col gap-3 border-b border-[var(--color-outline-variant)] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Library shelves"
            className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  id={`tab-${tab.id}`}
                  aria-selected={selected}
                  aria-controls={`panel-${tab.id}`}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                    selected
                      ? "bg-[var(--color-primary-container)] text-white shadow-xs"
                      : "border border-[var(--color-outline-variant)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {tab.label} ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-60">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-ink-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Filter your shelves..."
              aria-label="Filter books in your library"
              className="w-full rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface)] py-2 pl-8 pr-3 text-xs text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/70 focus:border-[var(--color-accent-gold)] focus:outline-none"
            />
          </div>
        </div>

        {/* Skeleton Loading */}
        {isLoading && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="animate-pulse space-y-3 rounded-2xl border border-[var(--color-outline-variant)] bg-[var(--color-surface)] p-4"
              >
                <div className="h-24 rounded-xl bg-[var(--color-paper-container)]" />
                <div className="h-4 w-3/4 rounded bg-[var(--color-paper-container)]" />
              </div>
            ))}
          </div>
        )}

        {/* Tab 1: Favorites */}
        {!isLoading && activeTab === "favorites" && (
          <section role="tabpanel" id="panel-favorites" aria-labelledby="tab-favorites">
            {filteredFavorites.length === 0 ? (
              <div className="my-12 rounded-2xl border border-dashed border-[var(--color-outline-soft)] bg-[var(--color-surface)] p-12 text-center">
                <BookmarkCheck
                  className="mx-auto mb-3 h-12 w-12 text-[var(--color-ink-muted)] opacity-45"
                  aria-hidden="true"
                />
                <h2 className="font-serif text-lg font-bold">
                  {q ? "No Matching Favorites" : "No Favorites Yet"}
                </h2>
                <p className="mx-auto mt-1 max-w-sm text-xs text-[var(--color-ink-muted)]">
                  Click the heart icon on any book card to save classics here.
                </p>
                <Link
                  href="/"
                  className="mt-4 inline-block rounded-xl bg-[var(--color-primary-container)] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
                >
                  Browse Ebooks
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredFavorites.map((fav) => {
                  const bmCount = getBookBookmarks(fav.book_id).length;
                  return (
                    <article
                      key={fav.book_id}
                      className="flex overflow-hidden rounded-2xl border border-[var(--color-outline-variant)] bg-[var(--color-surface)] p-4 shadow-2xs transition-all hover:border-[var(--color-accent-gold)]/60 hover:shadow-sm"
                    >
                      <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-lg bg-[var(--color-paper-container)] shadow-2xs">
                        <BookCover
                          src={fav.cover_url}
                          bookId={fav.book_id}
                          title={fav.title}
                          author={fav.author}
                        />
                      </div>
                      <div className="ml-4 flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <h3 className="line-clamp-1 font-serif text-sm font-bold text-[var(--color-ink)]">
                            {fav.title}
                          </h3>
                          <p className="mt-0.5 line-clamp-1 text-xs text-[var(--color-ink-muted)]">
                            {fav.author}
                          </p>
                          {bmCount > 0 && (
                            <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600">
                              <Bookmark className="h-3 w-3" aria-hidden="true" />
                              {bmCount} {bmCount === 1 ? "note" : "notes"}
                            </span>
                          )}
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <Link
                            href={`/read/${fav.book_id}`}
                            className="flex-1 rounded-xl bg-[var(--color-primary-container)] py-2 text-center text-xs font-bold text-white hover:opacity-90 transition-opacity"
                          >
                            Read Ebook
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleFavorite(fav)}
                            aria-label={`Remove ${fav.title} from favorites`}
                            className="rounded-xl border border-[var(--color-outline-variant)] p-2 text-[var(--color-ink-muted)] hover:border-red-500/40 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Tab 2: Currently Reading */}
        {!isLoading && activeTab === "reading" && (
          <section role="tabpanel" id="panel-reading" aria-labelledby="tab-reading">
            {filteredReading.length === 0 ? (
              <div className="my-12 rounded-2xl border border-dashed border-[var(--color-outline-soft)] bg-[var(--color-surface)] p-12 text-center">
                <BookOpen
                  className="mx-auto mb-3 h-12 w-12 text-[var(--color-ink-muted)] opacity-45"
                  aria-hidden="true"
                />
                <h2 className="font-serif text-lg font-bold">
                  {q ? "No Matching Active Books" : "No Active Books"}
                </h2>
                <p className="mx-auto mt-1 max-w-sm text-xs text-[var(--color-ink-muted)]">
                  Open any book from Discover to start reading. Your progress saves automatically.
                </p>
                <Link
                  href="/"
                  className="mt-4 inline-block rounded-xl bg-[var(--color-primary-container)] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
                >
                  Explore Catalog
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredReading.map((item) => {
                  const bmCount = getBookBookmarks(item.bookId).length;
                  return (
                    <article
                      key={item.bookId}
                      className="flex overflow-hidden rounded-2xl border border-[var(--color-outline-variant)] bg-[var(--color-surface)] p-4 shadow-2xs transition-all hover:border-[var(--color-accent-gold)]/60 hover:shadow-sm"
                    >
                      <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-lg bg-[var(--color-paper-container)] shadow-2xs">
                        <BookCover
                          src={item.coverUrl}
                          bookId={item.bookId}
                          title={item.title}
                          author={item.author}
                        />
                      </div>
                      <div className="ml-4 flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <h3 className="line-clamp-1 font-serif text-sm font-bold text-[var(--color-ink)]">
                            {item.title}
                          </h3>
                          <p className="mt-0.5 line-clamp-1 text-xs text-[var(--color-ink-muted)]">
                            {item.author}
                          </p>
                        </div>

                        <div className="mt-2.5">
                          <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[var(--color-ink-muted)]">
                            <span>
                              {bmCount > 0 ? `${bmCount} notes · ` : ""}Progress
                            </span>
                            <span className="font-mono">{Math.round(item.progressPercent)}%</span>
                          </div>
                          <div
                            role="progressbar"
                            aria-valuenow={Math.round(item.progressPercent)}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`${item.title} reading progress`}
                            className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-paper-container)]"
                          >
                            <div
                              className="h-full bg-[var(--color-accent-gold)] transition-all"
                              style={{ width: `${Math.max(item.progressPercent, 3)}%` }}
                            />
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-1.5">
                          <Link
                            href={`/read/${item.bookId}`}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[var(--color-paper-container)] py-2 text-xs font-bold text-[var(--color-primary-scholarly)] hover:bg-[var(--color-primary-container)] hover:text-white transition-colors"
                          >
                            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Resume</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => setBookFinished(item.bookId, true)}
                            aria-label={`Mark ${item.title} as finished`}
                            className="rounded-xl border border-[var(--color-outline-variant)] p-2 text-[var(--color-ink-muted)] hover:border-emerald-500/40 hover:text-emerald-500 transition-colors"
                          >
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeProgress(item.bookId)}
                            aria-label={`Remove ${item.title} from reading list`}
                            className="rounded-xl border border-[var(--color-outline-variant)] p-2 text-[var(--color-ink-muted)] hover:border-red-500/40 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Tab 3: Finished */}
        {!isLoading && activeTab === "finished" && (
          <section role="tabpanel" id="panel-finished" aria-labelledby="tab-finished">
            {filteredFinished.length === 0 ? (
              <div className="my-12 rounded-2xl border border-dashed border-[var(--color-outline-soft)] bg-[var(--color-surface)] p-12 text-center">
                <CheckCircle2
                  className="mx-auto mb-3 h-12 w-12 text-[var(--color-ink-muted)] opacity-45"
                  aria-hidden="true"
                />
                <h2 className="font-serif text-lg font-bold">
                  {q ? "No Matching Completed Books" : "No Completed Ebooks"}
                </h2>
                <p className="mx-auto mt-1 max-w-sm text-xs text-[var(--color-ink-muted)]">
                  Click &ldquo;Mark Done&rdquo; on any book card or inside the reader to add books here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredFinished.map((item) => (
                  <article
                    key={item.bookId}
                    className="flex overflow-hidden rounded-2xl border border-[var(--color-outline-variant)] bg-[var(--color-surface)] p-4 shadow-2xs"
                  >
                    <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-lg bg-[var(--color-paper-container)] shadow-2xs">
                      <BookCover
                        src={item.coverUrl}
                        bookId={item.bookId}
                        title={item.title}
                        author={item.author}
                      />
                    </div>
                    <div className="ml-4 flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="mb-1 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-500">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Finished</span>
                        </div>
                        <h3 className="line-clamp-1 font-serif text-sm font-bold text-[var(--color-ink)]">
                          {item.title}
                        </h3>
                        <p className="mt-0.5 line-clamp-1 text-xs text-[var(--color-ink-muted)]">
                          {item.author}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center gap-1.5">
                        <Link
                          href={`/read/${item.bookId}`}
                          className="flex-1 rounded-xl border border-[var(--color-outline-variant)] py-2 text-center text-xs font-bold text-[var(--color-ink)] hover:bg-[var(--color-paper-container-low)] transition-colors"
                        >
                          Re-read
                        </Link>
                        <button
                          type="button"
                          onClick={() => setBookFinished(item.bookId, false)}
                          aria-label={`Move ${item.title} back to currently reading`}
                          className="rounded-xl border border-[var(--color-outline-variant)] p-2 text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container)] transition-colors"
                        >
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeProgress(item.bookId)}
                          aria-label={`Remove ${item.title} from finished list`}
                          className="rounded-xl border border-[var(--color-outline-variant)] p-2 text-[var(--color-ink-muted)] hover:border-red-500/40 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab 4: Offline Saved EPUBs */}
        {!isLoading && activeTab === "offline" && (
          <section role="tabpanel" id="panel-offline" aria-labelledby="tab-offline">
            {filteredOffline.length === 0 ? (
              <div className="my-12 rounded-2xl border border-dashed border-[var(--color-outline-soft)] bg-[var(--color-surface)] p-12 text-center">
                <CloudCheck
                  className="mx-auto mb-3 h-12 w-12 text-[var(--color-ink-muted)] opacity-45"
                  aria-hidden="true"
                />
                <h2 className="font-serif text-lg font-bold">
                  {q ? "No Matching Offline Books" : "No Offline Books Saved"}
                </h2>
                <p className="mx-auto mt-1 max-w-sm text-xs text-[var(--color-ink-muted)]">
                  Open any book in the reader and tap &ldquo;Save Offline&rdquo; to cache it in your browser for instant, offline reading.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredOffline.map((item) => (
                  <article
                    key={item.bookId}
                    className="flex overflow-hidden rounded-2xl border border-[var(--color-outline-variant)] bg-[var(--color-surface)] p-4 shadow-2xs"
                  >
                    <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-lg bg-[var(--color-paper-container)] shadow-2xs">
                      <BookCover
                        src={item.coverUrl}
                        bookId={item.bookId}
                        title={item.title}
                        author={item.author}
                      />
                    </div>
                    <div className="ml-4 flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="mb-1 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-500">
                          <CloudCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            Offline Ready ·{" "}
                            {item.byteLength > 0
                              ? `${(item.byteLength / (1024 * 1024)).toFixed(1)} MB`
                              : "Cached"}
                          </span>
                        </div>
                        <h3 className="line-clamp-1 font-serif text-sm font-bold text-[var(--color-ink)]">
                          {item.title}
                        </h3>
                        <p className="mt-0.5 line-clamp-1 text-xs text-[var(--color-ink-muted)]">
                          {item.author}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <Link
                          href={`/read/${item.bookId}`}
                          className="flex-1 rounded-xl bg-[var(--color-primary-container)] py-2 text-center text-xs font-bold text-white hover:opacity-90 transition-opacity"
                        >
                          Read Offline
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeOfflineBook(item.bookId)}
                          aria-label={`Remove offline copy of ${item.title}`}
                          className="rounded-xl border border-[var(--color-outline-variant)] p-2 text-[var(--color-ink-muted)] hover:border-red-500/40 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function LibraryPage() {
  return (
    <ErrorBoundary fallbackTitle="Library Error">
      <Suspense
        fallback={
          <div className="p-8 text-center font-sans text-sm text-[var(--color-ink-muted)]">
            Loading library...
          </div>
        }
      >
        <LibraryContent />
      </Suspense>
    </ErrorBoundary>
  );
}
