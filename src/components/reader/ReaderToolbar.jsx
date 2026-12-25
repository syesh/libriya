"use client";

import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Heart,
  Maximize2,
  ScrollText,
} from "lucide-react";

export default function ReaderToolbar({
  visible,
  title,
  chapterTitle,
  progressPercent,
  flowMode,
  isFinished,
  isFavorite,
  onBack,
  onToggleFlowMode,
  onToggleFinished,
  onToggleFavorite,
  onToggleDistractionFree,
}) {
  return (
    <header
      className={`z-30 flex shrink-0 items-center justify-between border-b border-current/10 px-3 py-2 backdrop-blur-md transition-all duration-200 sm:px-4 ${
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none -translate-y-full opacity-0 h-0 overflow-hidden border-0 py-0"
      }`}
    >
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to catalog"
          className="flex min-h-[40px] min-w-[40px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-semibold hover:bg-current/10 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Back</span>
        </button>

        {title && (
          <div className="min-w-0 max-w-[160px] sm:max-w-xs md:max-w-md">
            <h1 className="truncate font-serif text-xs font-bold sm:text-sm">
              {title}
            </h1>
            {chapterTitle && (
              <p className="truncate font-sans text-[11px] opacity-65">
                {chapterTitle}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <button
          type="button"
          onClick={onToggleFlowMode}
          aria-label={
            flowMode === "scrolled"
              ? "Switch to page-by-page mode"
              : "Switch to continuous scroll mode"
          }
          className="hidden min-h-[36px] items-center gap-1 rounded-lg border border-current/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-current/10 transition-colors sm:inline-flex"
        >
          {flowMode === "scrolled" ? (
            <>
              <ScrollText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Scroll</span>
            </>
          ) : (
            <>
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pages</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleFinished}
          aria-pressed={isFinished}
          aria-label={
            isFinished ? "Mark book as still reading" : "Mark book as finished"
          }
          className={`inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
            isFinished
              ? "bg-emerald-500/20 text-emerald-600 ring-1 ring-emerald-500/30"
              : "border border-current/15 hover:bg-current/10"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">
            {isFinished ? "Finished" : "Mark Done"}
          </span>
        </button>

        {!isFinished && (
          <span
            aria-label={`Reading progress ${progressPercent} percent`}
            className="hidden px-1 font-mono text-xs font-medium opacity-75 sm:inline"
          >
            {progressPercent}%
          </span>
        )}

        <button
          type="button"
          onClick={onToggleFavorite}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl transition-colors ${
            isFavorite ? "text-rose-500" : "hover:bg-current/10"
          }`}
        >
          <Heart
            className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={onToggleDistractionFree}
          aria-label="Hide toolbars for distraction-free reading"
          className="hidden min-h-[40px] min-w-[40px] items-center justify-center rounded-xl hover:bg-current/10 transition-colors sm:flex"
        >
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
