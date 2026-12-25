"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  CloudCheck,
  Download,
  Globe,
  Heart,
  Library,
} from "lucide-react";
import BottomSheet from "@/components/ui/BottomSheet";
import BookCover from "@/components/ui/BookCover";
import { useLibrary } from "@/context/LibraryContext";
import { formatAuthors, getCoverUrl, getSourceBadge } from "@/lib/bookUtils";
import { prefetchEpub } from "@/lib/epubPrefetch";

export default function BookDetailSheet({ book, onClose }) {
  const {
    isFavorite,
    isOffline,
    toggleFavorite,
    progressMap,
    setBookFinished,
    getBookBookmarks,
  } = useLibrary();

  // Warm the EPUB binary while the user reads the book details
  useEffect(() => {
    if (!book) return;
    prefetchEpub({
      bookId: book.id,
      title: book.title,
      author: formatAuthors(book.authors),
      coverUrl: getCoverUrl(book),
    });
  }, [book]);

  if (!book) {
    return (
      <BottomSheet open={false} onClose={onClose} title="Book Details">
        <div />
      </BottomSheet>
    );
  }

  const bookKey = String(book.id);
  const authorName = formatAuthors(book.authors);
  const coverUrl = getCoverUrl(book);
  const sourceLabel = getSourceBadge(book);
  const isFav = isFavorite(bookKey);
  const offlineReady = isOffline(bookKey);
  const progress = progressMap[bookKey];
  const isFinished = Boolean(progress?.finished);
  const progressPct = progress ? Math.round(progress.progress_percent || 0) : 0;
  const bookmarkCount = getBookBookmarks(bookKey).length;

  const bookSnapshot = {
    title: book.title,
    author: authorName,
    cover_url: coverUrl,
  };

  return (
    <BottomSheet
      open={Boolean(book)}
      onClose={onClose}
      title={book.title}
      subtitle={`by ${authorName}`}
      maxWidth="34rem"
    >
      <div className="pb-2">
        <div className="flex flex-col gap-5 sm:flex-row">
          <div className="mx-auto h-48 w-32 shrink-0 overflow-hidden rounded-xl border border-[var(--color-outline-variant)] bg-[var(--color-paper-container)] shadow-md sm:mx-0">
            <BookCover
              src={coverUrl}
              bookId={book.id}
              title={book.title}
              author={authorName}
              priority
            />
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
            {/* Metadata Pills */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-paper-container)] px-2.5 py-1 text-[var(--color-primary-scholarly)]">
                <Library className="h-3 w-3" aria-hidden="true" />
                {sourceLabel}
              </span>

              {book.languages?.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-paper-container)] px-2.5 py-1 text-[var(--color-ink)] uppercase">
                  <Globe className="h-3 w-3 text-[var(--color-secondary-blue)]" aria-hidden="true" />
                  {book.languages.join(", ")}
                </span>
              )}

              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-paper-container)] px-2.5 py-1 text-[var(--color-ink-muted)]">
                <Download className="h-3 w-3" aria-hidden="true" />
                {(book.download_count || 0).toLocaleString()} downloads
              </span>

              {offlineReady && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-emerald-600">
                  <CloudCheck className="h-3 w-3" aria-hidden="true" />
                  Offline Ready
                </span>
              )}

              {bookmarkCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-amber-600">
                  <Bookmark className="h-3 w-3" aria-hidden="true" />
                  {bookmarkCount} {bookmarkCount === 1 ? "bookmark" : "bookmarks"}
                </span>
              )}
            </div>

            {/* Progress bar if started */}
            {progress && (
              <div className="rounded-xl border border-[var(--color-outline-variant)] bg-[var(--color-paper-container-low)] p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                  <span className="text-[var(--color-ink)]">
                    {isFinished ? "Completed" : "Reading Progress"}
                  </span>
                  <span className="font-mono text-[var(--color-primary-scholarly)]">
                    {isFinished ? "100%" : `${progressPct}%`}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-paper-container)]">
                  <div
                    className={`h-full ${
                      isFinished
                        ? "bg-emerald-500"
                        : "bg-[var(--color-accent-gold)]"
                    }`}
                    style={{ width: `${isFinished ? 100 : Math.max(progressPct, 3)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Primary Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Link
                href={`/read/${book.id}`}
                onClick={onClose}
                className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--color-primary-container)] px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-90 transition-opacity"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>
                  {progress && !isFinished && progressPct > 0
                    ? "Resume Reading"
                    : "Start Reading"}
                </span>
              </Link>

              <button
                type="button"
                onClick={() =>
                  toggleFavorite({
                    book_id: book.id,
                    title: book.title,
                    author: authorName,
                    cover_url: coverUrl,
                  })
                }
                aria-pressed={isFav}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                  isFav
                    ? "border-rose-500/40 bg-rose-500/15 text-rose-500"
                    : "border-[var(--color-outline-variant)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-paper-container-low)]"
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isFav ? "fill-current" : ""}`}
                  aria-hidden="true"
                />
                <span>{isFav ? "Saved" : "Favorite"}</span>
              </button>

              <button
                type="button"
                onClick={() => setBookFinished(book.id, !isFinished, bookSnapshot)}
                aria-pressed={isFinished}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                  isFinished
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-600"
                    : "border-[var(--color-outline-variant)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-paper-container-low)]"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{isFinished ? "Done" : "Mark Done"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Subjects & Bookshelves */}
        {(book.subjects?.length > 0 || book.bookshelves?.length > 0) && (
          <div className="mt-5 border-t border-[var(--color-outline-variant)] pt-4">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
              Topics &amp; Subjects
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {[...(book.bookshelves || []), ...(book.subjects || [])]
                .slice(0, 8)
                .map((tag, i) => (
                  <span
                    key={`${tag}-${i}`}
                    className="rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-paper-container-low)] px-2.5 py-1 text-[11px] text-[var(--color-ink-muted)]"
                  >
                    {tag}
                  </span>
                ))}
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
