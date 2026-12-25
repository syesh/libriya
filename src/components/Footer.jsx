import Link from "next/link";
import { BookOpen } from "lucide-react";
import { CATALOG_CATEGORIES } from "@/lib/bookUtils";

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-[var(--color-outline-variant)]/80 bg-[var(--color-surface)]/80 pb-20 md:pb-0">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-[var(--color-ink-muted)] sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--color-primary-container)] text-amber-200">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <span className="font-serif font-bold text-[var(--color-primary-scholarly)]">
            Libriya
          </span>
          <span aria-hidden="true" className="opacity-40">
            &bull;
          </span>
          <span>Project Gutenberg &amp; Gutendex</span>
        </div>

        <nav
          aria-label="Footer categories"
          className="flex flex-wrap items-center justify-center gap-4"
        >
          {CATALOG_CATEGORIES.slice(1).map((cat) => (
            <Link
              key={cat.id}
              href={`/?topic=${encodeURIComponent(cat.topic)}`}
              className="hover:text-[var(--color-primary-scholarly)] hover:underline transition-colors"
            >
              {cat.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
