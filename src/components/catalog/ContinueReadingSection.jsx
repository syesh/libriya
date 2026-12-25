"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLibrary } from "@/context/LibraryContext";
import { isCleanEnglishBook } from "@/lib/bookUtils";
import { prefetchEpub } from "@/lib/epubPrefetch";
import BookCover from "@/components/ui/BookCover";

export default function ContinueReadingSection() {
  const { user } = useAuth();
  const { progressMap, favorites } = useLibrary();

  // Strictly show only the 2 most recently read clean books for signed-in users
  const recentItems = useMemo(() => {
    if (!user) return [];
    const entries = Object.values(progressMap || {})
      .filter((p) => p && !p.finished && (p.progress_percent || 0) < 98)
      .sort((a, b) => (b.updated_at || "").localeCompare(a.updated_at || ""));

    const clean = [];
    for (const p of entries) {
      const key = String(p.book_id);
      const saved = favorites.find((f) => String(f.book_id) === key);
      const title = p.title || saved?.title || `Book #${key}`;
      if (!isCleanEnglishBook({ id: key, title, languages: ["en"] })) continue;
      clean.push({
        bookId: key,
        title,
        author: p.author || saved?.author || "Classic Author",
        coverUrl: p.cover_url || saved?.cover_url || "",
        progressPercent: Math.round(p.progress_percent || 0),
      });
      if (clean.length === 2) break;
    }
    return clean;
  }, [user, progressMap, favorites]);

  if (!user || recentItems.length === 0) return null;

  return (
    <section aria-labelledby="continue-reading-heading" className="mb-10 space-y-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <h2
          id="continue-reading-heading"
          className="font-serif text-xl font-semibold tracking-tight text-[var(--color-primary-scholarly)]"
        >
          Pick Up Where You Left Off
        </h2>

        <Link
          href="/library"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--color-accent-gold)] underline-offset-4 hover:text-[var(--color-primary-scholarly)] hover:underline transition-colors"
        >
          <span>View My Shelf</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {recentItems.map((item) => (
          <Link
            key={item.bookId}
            href={`/read/${item.bookId}`}
            onMouseEnter={() => prefetchEpub({ bookId: item.bookId })}
            className="group flex items-center gap-4 rounded-xl border border-[var(--color-outline-variant)]/85 bg-[var(--color-surface)] p-3.5 transition-colors hover:border-[var(--color-accent-gold)]/60"
          >
            <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded-l-xs rounded-r-sm border border-[var(--color-outline-variant)]/60 bg-[var(--color-paper-container)] shadow-xs">
              <BookCover
                src={item.coverUrl}
                bookId={item.bookId}
                title={item.title}
                author={item.author}
              />
              <div
                aria-hidden="true"
                className="book-spine-crease pointer-events-none absolute inset-0"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="truncate font-serif text-base font-semibold text-[var(--color-primary-scholarly)] transition-colors group-hover:text-[var(--color-accent-gold)]">
                  {item.title}
                </h3>
                <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-[var(--color-accent-gold)]">
                  {item.progressPercent}%
                </span>
              </div>
              <p className="truncate text-xs text-[var(--color-ink-muted)]">
                {item.author}
              </p>
              <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--color-paper-container)]">
                <div
                  className="h-full rounded-full bg-[var(--color-accent-gold)]"
                  style={{ width: `${Math.max(item.progressPercent, 4)}%` }}
                />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
