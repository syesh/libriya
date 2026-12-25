"use client";

import { CheckCircle2 } from "lucide-react";

export default function FinishedPromptBanner({
  visible,
  bookTitle,
  onMarkFinished,
  onDismiss,
}) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-2xl border border-emerald-500/30 bg-[var(--color-surface-elevated)] p-5 text-[var(--color-ink)] shadow-2xl"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-serif text-sm font-bold text-[var(--color-ink)]">
            Finished Reading?
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink-muted)]">
            You&rsquo;ve reached the end of{" "}
            <strong className="text-[var(--color-ink)]">
              {bookTitle || "this book"}
            </strong>
            . Would you like to mark it as completed?
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={onMarkFinished}
              className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition-colors"
            >
              Yes, Mark Finished
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-lg border border-[var(--color-outline-variant)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container)] transition-colors"
            >
              Not Yet
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
