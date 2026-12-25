"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Feather,
  Trash2,
} from "lucide-react";
import BottomSheet from "@/components/ui/BottomSheet";
import BookCover from "@/components/ui/BookCover";
import { useLibrary } from "@/context/LibraryContext";
import { formatAuthors, getCoverUrl } from "@/lib/bookUtils";
import { prefetchEpub } from "@/lib/epubPrefetch";

export default function BookDetailSheet({ book, onClose }) {
  const {
    isFavorite,
    toggleFavorite,
    progressMap,
    setBookFinished,
    removeProgress,
    getBookBookmarks,
  } = useLibrary();

  // Warm browser HTTP cache while reading book details
  useEffect(() => {
    if (!book) return;
    prefetchEpub({ bookId: book.id });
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
  const isSaved = isFavorite(bookKey);
  const progress = progressMap[bookKey];
  const isFinished = Boolean(progress?.finished);
  const progressPct = progress ? Math.round(progress.progress_percent || 0) : 0;
  const noteCount = getBookBookmarks(bookKey).length;

  const bookSnapshot = {
    title: book.title,
    author: authorName,
    cover_url: coverUrl,
  };

  const tags = [
    ...(book.subjects || []),
    ...(book.bookshelves || []),
  ]
    .filter((tag) => typeof tag === "string" && !/gutenberg|archive|open library/i.test(tag))
    .slice(0, 6);

  return (
    <BottomSheet
      open={Boolean(book)}
      onClose={onClose}
      title={book.title}
      subtitle={`by ${authorName}`}
      maxWidth="36rem"
    >
      <div className="pb-2">
        <div className="flex flex-col gap-6 sm:flex-row">
          <div className="book-spine-effect relative mx-auto aspect-[2/3] w-36 shrink-0 overflow-hidden rounded-l-xs rounded-r-md border border-[var(--color-outline-variant)]/70 bg-[var(--color-paper-container)] sm:mx-0">
            <BookCover
              src={coverUrl}
              bookId={book.id}
              title={book.title}
              author={authorName}
              priority
            />
            <div
              aria-hidden="true"
              className="book-spine-crease pointer-events-none absolute inset-0"
            />
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
            {/* Clean Reader-Focused Meta Pills */}
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
              <span className="inline-flex items-center rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-paper-container-low)] px-2.5 py-1 text-[var(--color-primary-scholarly)]">
                English Edition
              </span>

              {book.year && (
                <span className="inline-flex items-center rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-paper-container-low)] px-2.5 py-1 text-[var(--color-ink-muted)]">
                  {book.year}
                </span>
              )}

              {noteCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-brass-soft)]/70 px-2.5 py-1 font-semibold text-[var(--color-accent-gold)]">
                  <Feather className="h-3 w-3" aria-hidden="true" />
                  {noteCount} {noteCount === 1 ? "margin note" : "margin notes"}
                </span>
              )}
            </div>

            {book.description && (
              <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
                {book.description}
              </p>
            )}

            {/* Reading Progress if Started */}
            {progress && (
              <div className="rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-paper-container-low)] p-3.5">
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                  <span className="text-[var(--color-ink)]">
                    {isFinished ? "Completed" : "Reading Progress"}
                  </span>
                  <span className="font-mono text-[var(--color-accent-gold)]">
                    {isFinished ? "100%" : `${progressPct}%`}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-paper-container)]">
                  <div
                    className={`h-full rounded-full ${
                      isFinished
                        ? "bg-[var(--color-sage)]"
                        : "bg-[var(--color-accent-gold)]"
                    }`}
                    style={{
                      width: `${isFinished ? 100 : Math.max(progressPct, 3)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Purposeful Action Hierarchy */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                href={`/read/${book.id}`}
                onClick={onClose}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-primary-container)] px-4 text-sm font-semibold text-white transition-all hover:bg-[var(--color-primary-hover)] active:scale-95 sm:w-auto sm:flex-1"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>
                  {progress && !isFinished && progressPct > 0
                    ? "Resume Reading"
                    : "Open Book"}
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
                aria-pressed={isSaved}
                className={`flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3.5 text-sm font-semibold transition-all active:scale-95 sm:flex-none ${
                  isSaved
                    ? "border-[var(--color-accent-gold)]/50 bg-[var(--color-brass-soft)]/50 text-[var(--color-accent-gold)]"
                    : "border-[var(--color-outline-variant)] bg-[var(--color-surface)] text-[var(--color-primary-scholarly)] hover:bg-[var(--color-paper-container)]"
                }`}
              >
                {isSaved ? (
                  <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{isSaved ? "Bookmarked" : "Bookmark"}</span>
              </button>

              <button
                type="button"
                onClick={() => setBookFinished(book.id, !isFinished, bookSnapshot)}
                aria-pressed={isFinished}
                className={`flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3.5 text-sm font-semibold transition-all active:scale-95 sm:flex-none ${
                  isFinished
                    ? "border-[var(--color-sage)]/40 bg-[var(--color-sage-soft)] text-[var(--color-sage)]"
                    : "border-[var(--color-outline-variant)] bg-[var(--color-surface)] text-[var(--color-primary-scholarly)] hover:bg-[var(--color-paper-container)]"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{isFinished ? "Finished" : "Mark Done"}</span>
              </button>

              {progress && (
                <button
                  type="button"
                  onClick={() => {
                    removeProgress(bookKey);
                    onClose();
                  }}
                  aria-label={`Remove ${book.title} reading progress`}
                  title="Remove from Reading Progress"
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--color-outline-variant)] text-[var(--color-ink-muted)] transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Literary Themes & Subjects */}
        {tags.length > 0 && (
          <div className="mt-6 border-t border-[var(--color-outline-variant)] pt-4">
            <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
              Themes &amp; Subjects
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag, i) => (
                <span
                  key={`${tag}-${i}`}
                  className="rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-paper-container-low)] px-2.5 py-1 text-xs text-[var(--color-ink-muted)]"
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
