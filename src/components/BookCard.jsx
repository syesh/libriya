"use client";

import { memo } from "react";
import Link from "next/link";
import { Bookmark, BookmarkCheck, BookOpenText, CheckCircle2 } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { formatAuthors, getCoverUrl } from "@/lib/bookUtils";
import { prefetchEpub } from "@/lib/epubPrefetch";
import BookCover from "@/components/ui/BookCover";

const BookCard = memo(function BookCard({
  book,
  onSelectDetails,
  showProgressBar = false,
}) {
  const { isFavorite, toggleFavorite, progressMap } = useLibrary();

  const bookKey = String(book.id);
  const isSaved = isFavorite(bookKey);
  const progress = progressMap[bookKey];
  const isFinished = Boolean(progress?.finished);
  const coverUrl = getCoverUrl(book);
  const authorName = formatAuthors(book.authors);
  const progressPct = progress ? Math.round(progress.progress_percent) : 0;

  const handleIntentPrefetch = () => {
    prefetchEpub({ bookId: bookKey });
  };

  const handleSaveClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleFavorite({
      book_id: book.id,
      title: book.title,
      author: authorName,
      cover_url: coverUrl,
    });
  };

  const handleDetailsClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onSelectDetails?.(book);
  };

  return (
    <article
      onMouseEnter={handleIntentPrefetch}
      className="group flex flex-col"
    >
      {/* Tactile Physical Hardcover Volume */}
      <div className="book-card-cover relative mb-3.5 aspect-[2/3] w-full overflow-hidden rounded-l-sm rounded-r-lg border border-[var(--color-outline-variant)]/70 bg-[var(--color-surface)]">
        <Link
          href={`/read/${book.id}`}
          aria-label={`Open ${book.title} by ${authorName}`}
          className="block h-full w-full"
        >
          <BookCover
            src={coverUrl}
            bookId={book.id}
            title={book.title}
            author={authorName}
            className="transition-transform duration-500 group-hover:scale-[1.02]"
          />
          <div
            aria-hidden="true"
            className="book-spine-crease pointer-events-none absolute inset-0 z-10"
          />
        </Link>

        {/* Cohesive Top-Right Controls: Bookmark + Book Details */}
        <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSaveClick}
            aria-pressed={isSaved}
            aria-label={
              isSaved
                ? `Remove ${book.title} from My Shelf`
                : `Save ${book.title} to My Shelf`
            }
            title={isSaved ? "Saved on My Shelf" : "Save to My Shelf"}
            className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm shadow-sm transition-all duration-150 active:scale-95 ${
              isSaved
                ? "border-[var(--color-accent-gold)]/40 bg-[var(--color-surface)]/95 text-[var(--color-accent-gold)]"
                : "border-[var(--color-outline-variant)]/70 bg-[var(--color-surface)]/90 text-[var(--color-primary-scholarly)] hover:bg-[var(--color-surface)]"
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Bookmark className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {onSelectDetails && (
            <button
              type="button"
              onClick={handleDetailsClick}
              aria-label={`View book details for ${book.title}`}
              title="Book Details"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-outline-variant)]/70 bg-[var(--color-surface)]/90 text-[var(--color-primary-scholarly)] backdrop-blur-sm shadow-sm transition-all duration-150 hover:bg-[var(--color-surface)] hover:text-[var(--color-accent-gold)] active:scale-95"
            >
              <BookOpenText className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Subtle Reader Progress / Completion Pill (only when active) */}
        {(isFinished || (progress && progressPct > 0)) && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10">
            {isFinished ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--color-sage)]/25 bg-[var(--color-surface)]/95 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-sage)] shadow-sm">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Finished
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-[var(--color-accent-gold)]/25 bg-[var(--color-surface)]/95 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-accent-gold)] shadow-sm">
                {progressPct}% read
              </span>
            )}
          </div>
        )}
      </div>

      {/* Pure Editorial Title & Author (+ Hairline Progress Bar on My Shelf) */}
      <h3 className="font-serif text-[16px] font-semibold leading-snug text-[var(--color-primary-scholarly)] line-clamp-2">
        <Link
          href={`/read/${book.id}`}
          className="transition-colors hover:text-[var(--color-accent-gold)]"
        >
          {book.title}
        </Link>
      </h3>
      <p className="mt-0.5 text-xs text-[var(--color-ink-muted)] line-clamp-1">
        {authorName}
      </p>

      {showProgressBar && progress && !isFinished && progressPct > 0 && (
        <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[var(--color-paper-container)]">
          <div
            className="h-full rounded-full bg-[var(--color-accent-gold)]"
            style={{ width: `${Math.max(progressPct, 4)}%` }}
          />
        </div>
      )}
    </article>
  );
});

export default BookCard;
