"use client";

import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Feather,
  List,
  ScrollText,
} from "lucide-react";

export default function MobileReaderBar({
  visible,
  theme,
  flowMode,
  bookmarkCount,
  hasToc,
  onPrev,
  onNext,
  onToggleFlowMode,
  onOpenBookmarks,
  onOpenToc,
  onOpenSettings,
}) {
  const dockSurface =
    theme === "dark"
      ? "border-white/12 bg-[#1c2029]/92 text-[#e6e2da]"
      : theme === "sepia"
      ? "border-[#cbbca2]/70 bg-[#faf4e8]/92 text-[#4a3728]"
      : "border-[#d8d3c8]/80 bg-white/92 text-[#1c1c18]";

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-3 transition-all duration-300 sm:bottom-6 ${
        visible
          ? "translate-y-0 opacity-100"
          : "translate-y-8 opacity-0"
      }`}
    >
      <nav
        aria-label="Reading controls"
        className={`pointer-events-auto flex items-center gap-0.5 rounded-full border px-2 py-1.5 shadow-lg backdrop-blur-md sm:gap-1 sm:px-2.5 ${dockSurface}`}
      >
        {/* Mobile Paginated Previous */}
        {flowMode === "paginated" && (
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous page"
            className="flex h-9 w-9 items-center justify-center rounded-full opacity-75 transition-all hover:bg-current/8 hover:opacity-100 active:scale-95 lg:hidden"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        {/* Table of Contents */}
        {hasToc && (
          <button
            type="button"
            onClick={onOpenToc}
            aria-label="Table of contents"
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium opacity-80 transition-all hover:bg-current/8 hover:opacity-100 active:scale-95"
          >
            <List className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Contents</span>
          </button>
        )}

        {/* Distinctive Fountain-Pen / Quill Margin Notes Control */}
        <button
          type="button"
          onClick={onOpenBookmarks}
          aria-label={`Margin notes and bookmarks (${bookmarkCount})`}
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-all hover:bg-current/8 active:scale-95"
        >
          <Feather
            className="h-4 w-4 text-[var(--color-accent-gold)]"
            aria-hidden="true"
          />
          <span className="hidden sm:inline">Notes</span>
          {bookmarkCount > 0 && (
            <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--color-brass-soft)] px-1 text-[10px] font-semibold text-[#683c00] dark:text-[#f5d59c]">
              {bookmarkCount}
            </span>
          )}
        </button>

        <div
          aria-hidden="true"
          className="mx-0.5 h-4 w-px bg-current/15"
        />

        {/* Editorial Typographic "Aa" Button */}
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Typography and paper surface"
          title="Typography & Paper"
          className="inline-flex h-9 items-center gap-1 rounded-full px-3 transition-all hover:bg-current/8 active:scale-95"
        >
          <span className="font-serif text-[15px] font-semibold tracking-tight">
            Aa
          </span>
        </button>

        {/* Pages / Scroll Reading Mode Toggle */}
        <button
          type="button"
          onClick={onToggleFlowMode}
          aria-label={
            flowMode === "scrolled"
              ? "Switch to paginated pages"
              : "Switch to continuous scroll"
          }
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium opacity-80 transition-all hover:bg-current/8 hover:opacity-100 active:scale-95"
        >
          {flowMode === "scrolled" ? (
            <>
              <ScrollText className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Scroll</span>
            </>
          ) : (
            <>
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Pages</span>
            </>
          )}
        </button>

        {/* Mobile Paginated Next */}
        {flowMode === "paginated" && (
          <button
            type="button"
            onClick={onNext}
            aria-label="Next page"
            className="flex h-9 w-9 items-center justify-center rounded-full opacity-75 transition-all hover:bg-current/8 hover:opacity-100 active:scale-95 lg:hidden"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </nav>
    </div>
  );
}
