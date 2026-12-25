"use client";

import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Focus,
} from "lucide-react";

export default function ReaderToolbar({
  visible,
  title,
  chapterTitle,
  isFinished,
  isFavorite,
  onBack,
  onToggleFinished,
  onToggleFavorite,
  onToggleDistractionFree,
}) {
  return (
    <header
      className={`z-30 shrink-0 backdrop-blur-md transition-all duration-300 ${
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none h-0 -translate-y-full overflow-hidden opacity-0"
      }`}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
        {/* Left: Whisper-quiet Library back button */}
        <button
          type="button"
          onClick={onBack}
          aria-label="Return to library"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium opacity-75 transition-all hover:bg-current/8 hover:opacity-100 active:scale-95"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Library</span>
        </button>

        {/* Center: Refined Small-Caps Running Book Header */}
        {title && (
          <div className="hidden min-w-0 max-w-md items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.18em] opacity-70 select-none sm:flex">
            <span className="truncate">{title}</span>
            {chapterTitle && (
              <>
                <span aria-hidden="true" className="text-[var(--color-accent-gold)]">
                  &middot;
                </span>
                <span className="truncate">{chapterTitle}</span>
              </>
            )}
          </div>
        )}

        {/* Right: Quiet Bookmark, Mark Finished & Focus Mode */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? "Remove from shelf" : "Save book to shelf"}
            title={isFavorite ? "Saved on Shelf" : "Save to Shelf"}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition-all active:scale-95 ${
              isFavorite
                ? "text-[var(--color-accent-gold)]"
                : "opacity-70 hover:bg-current/8 hover:opacity-100"
            }`}
          >
            {isFavorite ? (
              <BookmarkCheck className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Bookmark className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleFinished}
            aria-pressed={isFinished}
            aria-label={
              isFinished ? "Mark as still reading" : "Mark book as finished"
            }
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-all active:scale-95 ${
              isFinished
                ? "bg-emerald-600/15 text-emerald-700 dark:text-emerald-300"
                : "opacity-75 hover:bg-emerald-600/10 hover:opacity-100"
            }`}
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span className="hidden md:inline">
              {isFinished ? "Finished" : "Mark Finished"}
            </span>
          </button>

          <div
            aria-hidden="true"
            className="mx-1 hidden h-4 w-px bg-current/15 sm:block"
          />

          <button
            type="button"
            onClick={onToggleDistractionFree}
            aria-label="Enter focus mode"
            title="Focus Mode"
            className="hidden h-9 w-9 items-center justify-center rounded-lg opacity-70 transition-all hover:bg-current/8 hover:opacity-100 active:scale-95 sm:flex"
          >
            <Focus className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
