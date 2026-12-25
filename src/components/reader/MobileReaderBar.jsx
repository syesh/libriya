"use client";

import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  CloudDownload,
  CloudCheck,
  List,
  SlidersHorizontal,
} from "lucide-react";

export default function MobileReaderBar({
  visible,
  flowMode,
  progressPercent,
  bookmarkCount,
  isOfflineCached,
  savingOffline,
  hasToc,
  onPrev,
  onNext,
  onOpenBookmarks,
  onToggleOffline,
  onOpenToc,
  onOpenSettings,
}) {
  return (
    <div
      className={`pb-safe z-30 shrink-0 border-t border-current/10 px-3 pt-1.5 backdrop-blur-md transition-all duration-200 ${
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-full opacity-0 h-0 overflow-hidden border-0 py-0"
      }`}
    >
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-1">
        {flowMode === "paginated" ? (
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous page"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl hover:bg-current/10 transition-colors"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : (
          <span className="min-w-[44px] pl-1 font-mono text-xs font-semibold opacity-75">
            {progressPercent}%
          </span>
        )}

        <div className="flex items-center gap-1 sm:gap-2">
          {hasToc && (
            <button
              type="button"
              onClick={onOpenToc}
              aria-label="Table of contents"
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold hover:bg-current/10 transition-colors"
            >
              <List className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Contents</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenBookmarks}
            aria-label={`Bookmarks and notes (${bookmarkCount})`}
            className="relative flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold hover:bg-current/10 transition-colors"
          >
            <Bookmark className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Bookmarks</span>
            {bookmarkCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-[#0f1f33]">
                {bookmarkCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleOffline}
            disabled={savingOffline}
            aria-pressed={isOfflineCached}
            aria-label={
              isOfflineCached ? "Remove offline copy" : "Save book for offline reading"
            }
            className={`flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
              isOfflineCached
                ? "text-emerald-500 hover:bg-emerald-500/10"
                : "hover:bg-current/10"
            }`}
          >
            {isOfflineCached ? (
              <CloudCheck className="h-4 w-4" aria-hidden="true" />
            ) : (
              <CloudDownload className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {savingOffline
                ? "Saving..."
                : isOfflineCached
                ? "Offline Ready"
                : "Save Offline"}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Reading appearance and layout settings"
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold hover:bg-current/10 transition-colors"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Appearance</span>
          </button>
        </div>

        {flowMode === "paginated" ? (
          <button
            type="button"
            onClick={onNext}
            aria-label="Next page"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl hover:bg-current/10 transition-colors"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : (
          <span className="min-w-[44px] text-right text-[10px] font-medium opacity-55">
            Tap to hide
          </span>
        )}
      </div>
    </div>
  );
}
