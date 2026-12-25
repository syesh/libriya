"use client";

import Link from "next/link";
import { Bookmark, BookmarkCheck, BookOpen } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { prefetchEpub } from "@/lib/epubPrefetch";
import BookCover from "@/components/ui/BookCover";

export default function BookOfTheDayHero({ book }) {
  const { isFavorite, toggleFavorite } = useLibrary();
  const isFav = isFavorite(book.id);

  const handleToggleFavorite = () => {
    toggleFavorite({
      book_id: book.id,
      title: book.title,
      author: book.author,
      cover_url: book.coverUrl,
    });
  };

  const handlePrefetch = () => {
    prefetchEpub({
      bookId: book.id,
      title: book.title,
      author: book.author,
      coverUrl: book.coverUrl,
    });
  };

  return (
    <section
      aria-labelledby="book-of-the-day-heading"
      onMouseEnter={handlePrefetch}
      className="mb-10 rounded-xl border border-[var(--color-outline-variant)] border-t-2 border-t-[var(--color-accent-gold)] bg-[var(--color-paper-container-low)] p-6 sm:p-9 lg:p-11"
    >
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left Column: Reader-Focused Editorial Spotlight */}
        <div className="space-y-4 text-center lg:col-span-7 lg:space-y-5 lg:text-left">
          <div className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-[var(--color-accent-gold)]">
            <span
              aria-hidden="true"
              className="h-px w-5 bg-[var(--color-accent-gold)]"
            />
            <span>Book of the Day &middot; {book.readTime}</span>
          </div>

          <div className="space-y-1.5">
            <h1
              id="book-of-the-day-heading"
              className="font-serif text-3xl font-bold leading-[1.1] tracking-tight text-[var(--color-primary-scholarly)] sm:text-4xl lg:text-5xl"
            >
              {book.title}
            </h1>
            <p className="font-serif text-lg italic text-[var(--color-ink-muted)] sm:text-xl lg:text-2xl">
              by {book.author}
            </p>
          </div>

          <p className="mx-auto max-w-xl text-sm leading-relaxed text-[var(--color-ink-muted)] sm:text-base lg:mx-0">
            {book.description}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2 lg:justify-start">
            <Link
              href={`/read/${book.id}`}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--color-primary-container)] px-5 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-[var(--color-primary-hover)] active:scale-95"
            >
              <BookOpen className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>Open Book</span>
            </Link>

            <button
              type="button"
              onClick={handleToggleFavorite}
              aria-pressed={isFav}
              className={`inline-flex h-11 items-center gap-2 rounded-lg border px-5 text-sm font-semibold transition-all duration-150 active:scale-95 ${
                isFav
                  ? "border-[var(--color-accent-gold)]/50 bg-[var(--color-brass-soft)]/50 text-[var(--color-accent-gold)] hover:bg-[var(--color-brass-soft)]/70"
                  : "border-[var(--color-outline-variant)] bg-[var(--color-surface)] text-[var(--color-primary-scholarly)] hover:bg-[var(--color-paper-container)]"
              }`}
            >
              {isFav ? (
                <BookmarkCheck className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Bookmark className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
              <span>{isFav ? "Saved on Shelf" : "Save to Shelf"}</span>
            </button>
          </div>
        </div>

        {/* Right Column: Tactile Physical Hardcover */}
        <div className="flex items-center justify-center lg:col-span-5 lg:justify-end">
          <Link
            href={`/read/${book.id}`}
            aria-label={`Open ${book.title}`}
            className="book-spine-effect group relative aspect-[2/3] w-44 shrink-0 overflow-hidden rounded-l-sm rounded-r-md border border-[var(--color-outline-variant)]/70 bg-[var(--color-surface)] transition-transform duration-300 hover:-translate-y-1 sm:w-52 lg:w-56"
          >
            <BookCover
              src={book.coverUrl}
              bookId={book.id}
              title={book.title}
              author={book.author}
              priority
              className="transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="book-spine-crease pointer-events-none absolute inset-0 z-10"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
