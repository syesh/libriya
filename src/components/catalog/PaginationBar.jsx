"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { CATALOG_PAGE_SIZE } from "@/lib/bookUtils";

export default function PaginationBar({
  page,
  hasPrev,
  hasNext,
  totalCount,
  onPageChange,
}) {
  const totalPages =
    totalCount > 0 ? Math.ceil(totalCount / CATALOG_PAGE_SIZE) : null;

  return (
    <nav
      aria-label="Catalog pagination"
      className="mt-12 flex items-center justify-between gap-3 border-t border-[var(--color-outline-variant)] pb-4 pt-7"
    >
      <button
        type="button"
        disabled={!hasPrev || page <= 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[var(--color-primary-scholarly)] transition-all hover:bg-[var(--color-paper-container)] active:scale-95 disabled:pointer-events-none disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">Previous Page</span>
        <span className="sm:hidden">Prev</span>
      </button>

      <span className="font-serif text-sm font-medium text-[var(--color-ink-muted)]">
        Page{" "}
        <strong className="font-semibold text-[var(--color-primary-scholarly)]">
          {page}
        </strong>
        {totalPages ? ` of ${totalPages.toLocaleString()}` : ""}
      </span>

      <button
        type="button"
        disabled={!hasNext}
        onClick={() => onPageChange(page + 1)}
        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[var(--color-primary-scholarly)] transition-all hover:bg-[var(--color-paper-container)] active:scale-95 disabled:pointer-events-none disabled:opacity-40"
      >
        <span className="hidden sm:inline">Next Page</span>
        <span className="sm:hidden">Next</span>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
