"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export default function PaginationBar({
  page,
  hasPrev,
  hasNext,
  totalCount,
  onPageChange,
}) {
  const totalPages = totalCount > 0 ? Math.ceil(totalCount / 32) : null;

  return (
    <nav
      aria-label="Catalog pagination"
      className="mt-10 flex items-center justify-between gap-2 border-t border-[var(--color-outline-variant)] pb-4 pt-6 sm:mt-12 sm:pt-8"
    >
      <button
        type="button"
        disabled={!hasPrev || page <= 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
        className="flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface)] px-4 py-2 text-xs font-bold text-[var(--color-ink)] shadow-xs transition-all hover:border-[var(--color-accent-gold)] active:scale-95 disabled:pointer-events-none disabled:opacity-35 sm:px-5"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">Previous Page</span>
        <span className="sm:hidden">Prev</span>
      </button>

      <span className="rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-paper-container)] px-3.5 py-1.5 font-serif text-xs font-bold text-[var(--color-primary-scholarly)]">
        Page {page}
        {totalPages ? ` / ${totalPages.toLocaleString()}` : ""}
      </span>

      <button
        type="button"
        disabled={!hasNext}
        onClick={() => onPageChange(page + 1)}
        className="flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface)] px-4 py-2 text-xs font-bold text-[var(--color-ink)] shadow-xs transition-all hover:border-[var(--color-accent-gold)] active:scale-95 disabled:pointer-events-none disabled:opacity-35 sm:px-5"
      >
        <span className="hidden sm:inline">Next Page</span>
        <span className="sm:hidden">Next</span>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
