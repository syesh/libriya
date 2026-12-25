"use client";

import { memo } from "react";
import Link from "next/link";
import {
  Heart,
  BookOpen,
  CheckCircle2,
  CloudCheck,
  Info,
} from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { formatAuthors, getCoverUrl, getSourceBadge } from "@/lib/bookUtils";
import { prefetchEpub } from "@/lib/epubPrefetch";
import BookCover from "@/components/ui/BookCover";

const BookCard = memo(function BookCard({ book, onSelectDetails }) {
  const { isFavorite, isOffline, toggleFavorite, progressMap, setBookFinished } =
    useLibrary();

  const bookKey = String(book.id);
  const isFav = isFavorite(bookKey);
  const offlineReady = isOffline(bookKey);
  const progress = progressMap[bookKey];
  const isFinished = Boolean(progress?.finished);
  const coverUrl = getCoverUrl(book);
  const authorName = formatAuthors(book.authors);
  const sourceBadge = getSourceBadge(book);
  const progressPct = progress ? Math.round(progress.progress_percent) : 0;

  const bookSnapshot = {
    title: book.title,
    author: authorName,
    cover_url: coverUrl,
  };

  const handleIntentPrefetch = () => {
    prefetchEpub({
      bookId: bookKey,
      title: book.title,
      author: authorName,
      coverUrl,
    });
  };

  const handleFavoriteClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleFavorite({
      book_id: book.id,
      title: book.title,
      author: authorName,
      cover_url: coverUrl,
    });
  };

  const handleToggleFinished = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await setBookFinished(book.id, !isFinished, bookSnapshot);
  };

  return (
    <article
      onMouseEnter={handleIntentPrefetch}
      className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--color-outline-variant)] bg-[var(--color-surface)] p-3 shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:border-[var(--color-accent-gold)]/60 hover:shadow-lg sm:p-3.5"
    >
      {/* Book Cover Container */}
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-[var(--color-paper-container)] shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-2 bg-gradient-to-r from-black/25 via-white/10 to-transparent"
        />

        <BookCover
          src={coverUrl}
          bookId={book.id}
          title={book.title}
          author={authorName}
          className="transition-transform duration-500 group-hover:scale-105"
        />

        {/* Top-Left Status Badges */}
        <div className="absolute left-2 top-2 z-10 flex flex-col gap-1">
          {progress && (
            <>
              {isFinished ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/95 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Finished
                </span>
              ) : progressPct > 0 ? (
                <span className="inline-flex items-center rounded-full bg-[#0f1f33]/90 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200 shadow-sm">
                  {progressPct}%
                </span>
              ) : null}
            </>
          )}
          {offlineReady && (
            <span
              title="Available offline"
              className="inline-flex w-fit items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 backdrop-blur-xs"
            >
              <CloudCheck className="h-3 w-3" aria-hidden="true" />
              Offline
            </span>
          )}
          {sourceBadge !== "Gutenberg" && (
            <span className="inline-flex w-fit items-center rounded-full bg-black/65 px-2 py-0.5 text-[9px] font-semibold text-sky-200 backdrop-blur-xs">
              {sourceBadge}
            </span>
          )}
        </div>

        {/* Top-Right Favorite Button */}
        <button
          type="button"
          onClick={handleFavoriteClick}
          aria-pressed={isFav}
          aria-label={
            isFav
              ? `Remove ${book.title} from favorites`
              : `Add ${book.title} to favorites`
          }
          className={`absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/40 backdrop-blur-md transition-all hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
            isFav
              ? "bg-rose-500 text-white shadow-md"
              : "bg-black/45 text-white hover:bg-black/65"
          }`}
        >
          <Heart
            className={`h-4 w-4 ${isFav ? "fill-current" : ""}`}
            aria-hidden="true"
          />
        </button>

        {/* Bottom Cover Progress Strip */}
        {progress && !isFinished && progressPct > 0 && (
          <div className="absolute bottom-0 left-0 right-0 z-10 h-1.5 bg-black/30">
            <div
              className="h-full bg-gradient-to-r from-amber-300 to-amber-400"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}

        {/* Hover / Focus Quick Read Overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-[#0b1929]/80 via-[#0b1929]/35 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
          <Link
            href={`/read/${book.id}`}
            aria-label={`Read ${book.title}`}
            className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#0f1f33] shadow-lg transition-transform hover:scale-105"
          >
            <BookOpen
              className="h-4 w-4 text-[#c68b3e]"
              aria-hidden="true"
            />
            <span>
              {progress && !isFinished && progressPct > 0
                ? "Resume"
                : "Read Now"}
            </span>
          </Link>
        </div>
      </div>

      {/* Book Metadata */}
      <div className="mt-3 flex flex-1 flex-col justify-between gap-2.5">
        <div>
          <h3 className="font-serif text-[13.5px] font-bold leading-snug text-[var(--color-ink)] line-clamp-2 sm:text-[14px]">
            <Link
              href={`/read/${book.id}`}
              className="hover:text-[var(--color-secondary-blue)] transition-colors"
            >
              {book.title}
            </Link>
          </h3>
          <p className="mt-1 font-sans text-xs font-medium text-[var(--color-ink-muted)] line-clamp-1">
            {authorName}
          </p>
        </div>

        <div className="flex items-center justify-between gap-1 border-t border-[var(--color-outline-variant)]/70 pt-2.5 text-[11px]">
          <button
            type="button"
            onClick={handleToggleFinished}
            aria-pressed={isFinished}
            aria-label={
              isFinished
                ? `Unmark ${book.title} as finished`
                : `Mark ${book.title} as finished`
            }
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 font-semibold transition-colors ${
              isFinished
                ? "bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-500/30"
                : "bg-[var(--color-paper-container)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            }`}
          >
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            <span>{isFinished ? "Done" : "Mark Done"}</span>
          </button>

          <div className="flex items-center gap-1">
            {onSelectDetails && (
              <button
                type="button"
                onClick={() => onSelectDetails(book)}
                aria-label={`Details for ${book.title}`}
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container)] hover:text-[var(--color-ink)] transition-colors"
              >
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            <Link
              href={`/read/${book.id}`}
              aria-label={`Open EPUB for ${book.title}`}
              className="font-bold text-[var(--color-secondary-blue)] hover:underline"
            >
              Read &rarr;
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
});

export default BookCard;
