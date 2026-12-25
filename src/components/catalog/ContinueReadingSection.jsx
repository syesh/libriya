"use client";

import { useMemo } from "react";
import Link from "next/link";
import { BookOpen, ArrowRight } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import BookCover from "@/components/ui/BookCover";

export default function ContinueReadingSection() {
  const { progressMap, favorites, offlineBooks } = useLibrary();

  const recentItems = useMemo(() => {
    const entries = Object.values(progressMap || {})
      .filter((p) => p && !p.finished && (p.progress_percent || 0) < 98)
      .sort((a, b) => (b.updated_at || "").localeCompare(a.updated_at || ""))
      .slice(0, 4);

    return entries.map((p) => {
      const key = String(p.book_id);
      const fav = favorites.find((f) => String(f.book_id) === key);
      const off = offlineBooks.find((o) => String(o.bookId) === key);
      return {
        bookId: key,
        title: p.title || fav?.title || off?.title || `Book #${key}`,
        author: p.author || fav?.author || off?.author || "Public Domain Edition",
        coverUrl: p.cover_url || fav?.cover_url || off?.coverUrl || "",
        progressPercent: Math.round(p.progress_percent || 0),
      };
    });
  }, [progressMap, favorites, offlineBooks]);

  if (recentItems.length === 0) return null;

  return (
    <section aria-labelledby="continue-reading-heading" className="mb-10">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2
            id="continue-reading-heading"
            className="font-serif text-xl font-bold tracking-tight text-[var(--color-ink)]"
          >
            Continue Reading
          </h2>
          <p className="text-xs text-[var(--color-ink-muted)]">
            Pick up right where you left off
          </p>
        </div>

        <Link
          href="/library"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-secondary-blue)] hover:underline"
        >
          <span>Full Library</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4">
        {recentItems.map((item) => (
          <Link
            key={item.bookId}
            href={`/read/${item.bookId}`}
            className="group flex w-[260px] shrink-0 items-center gap-3.5 rounded-2xl border border-[var(--color-outline-variant)] bg-[var(--color-surface)] p-3 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-[var(--color-accent-gold)]/60 hover:shadow-md sm:w-auto"
          >
            <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-[var(--color-paper-container)] shadow-xs">
              <BookCover
                src={item.coverUrl}
                bookId={item.bookId}
                title={item.title}
                author={item.author}
              />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-1 font-serif text-xs font-bold text-[var(--color-ink)] group-hover:text-[var(--color-secondary-blue)] transition-colors">
                {item.title}
              </h3>
              <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--color-ink-muted)]">
                {item.author}
              </p>

              <div className="mt-2.5">
                <div className="mb-1 flex items-center justify-between text-[10px] font-semibold text-[var(--color-ink-muted)]">
                  <span className="inline-flex items-center gap-1 text-[var(--color-primary-scholarly)]">
                    <BookOpen className="h-3 w-3" aria-hidden="true" />
                    Resume
                  </span>
                  <span className="font-mono">{item.progressPercent}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-paper-container)]">
                  <div
                    className="h-full bg-[var(--color-accent-gold)]"
                    style={{ width: `${Math.max(item.progressPercent, 4)}%` }}
                  />
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
