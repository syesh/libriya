"use client";

import { useState } from "react";
import { Bookmark, BookmarkPlus, Edit3, Trash2, Check, X } from "lucide-react";
import BottomSheet from "@/components/ui/BottomSheet";

export default function BookmarksSheet({
  open,
  onClose,
  bookmarks,
  currentCfi,
  chapterTitle,
  progressPercent,
  onAddBookmark,
  onJumpToCfi,
  onUpdateNote,
  onRemoveBookmark,
}) {
  const [newNote, setNewNote] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState("");

  const handleSaveNew = (e) => {
    e.preventDefault();
    if (!currentCfi) return;
    onAddBookmark({
      cfi: currentCfi,
      chapterTitle,
      progressPercent,
      note: newNote,
    });
    setNewNote("");
  };

  const startEdit = (bm) => {
    setEditingId(bm.id);
    setEditingText(bm.note || "");
  };

  const commitEdit = (id) => {
    onUpdateNote(id, editingText);
    setEditingId(null);
    setEditingText("");
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Bookmarks & Notes"
      subtitle={`${bookmarks.length} saved in this book`}
      maxWidth="30rem"
    >
      {/* Add Current Position Form */}
      <form
        onSubmit={handleSaveNew}
        className="mb-5 rounded-xl border border-[var(--color-outline-variant)] bg-[var(--color-paper-container-low)] p-3.5"
      >
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--color-ink)]">
            Save Current Page
          </span>
          <span className="font-mono text-[11px] text-[var(--color-ink-muted)]">
            {chapterTitle ? `${chapterTitle} · ` : ""}
            {progressPercent}%
          </span>
        </div>
        <textarea
          rows={2}
          maxLength={500}
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          placeholder="Add an optional personal note or quote..."
          className="w-full resize-none rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] p-2.5 text-xs text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/60 focus:border-[var(--color-accent-gold)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-gold)]/20"
        />
        <button
          type="submit"
          disabled={!currentCfi}
          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--color-primary-container)] py-2 text-xs font-bold text-white shadow-xs hover:opacity-90 transition-opacity disabled:opacity-40"
        >
          <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
          <span>Add Bookmark Here</span>
        </button>
      </form>

      {/* Saved Bookmarks List */}
      {bookmarks.length === 0 ? (
        <div className="py-8 text-center">
          <Bookmark
            className="mx-auto mb-2 h-9 w-9 text-[var(--color-ink-muted)] opacity-40"
            aria-hidden="true"
          />
          <p className="font-serif text-sm font-bold text-[var(--color-ink)]">
            No bookmarks yet
          </p>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            Save favorite passages or mark your place with a note above.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5 pb-2">
          {bookmarks.map((bm) => {
            const isEditing = editingId === bm.id;
            const dateStr = bm.createdAt
              ? new Date(bm.createdAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })
              : "";

            return (
              <li
                key={bm.id}
                className="rounded-xl border border-[var(--color-outline-variant)] bg-[var(--color-surface)] p-3.5 transition-colors hover:border-[var(--color-accent-gold)]/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToCfi(bm.cfi);
                      onClose();
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center rounded-full bg-[var(--color-paper-container)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--color-primary-scholarly)]">
                        {bm.progressPercent}%
                      </span>
                      <span className="truncate font-serif text-xs font-bold text-[var(--color-ink)]">
                        {bm.chapterTitle || "Saved Position"}
                      </span>
                    </div>
                    {dateStr && (
                      <p className="mt-0.5 text-[10px] text-[var(--color-ink-muted)]">
                        Saved {dateStr} · Tap to jump
                      </p>
                    )}
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(bm)}
                      aria-label="Edit bookmark note"
                      className="rounded-lg p-1.5 text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container)] hover:text-[var(--color-ink)]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveBookmark(bm.id)}
                      aria-label="Delete bookmark"
                      className="rounded-lg p-1.5 text-[var(--color-ink-muted)] hover:bg-red-500/10 hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="mt-2.5 space-y-2">
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      className="w-full resize-none rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-paper-container-low)] p-2 text-xs text-[var(--color-ink)] focus:border-[var(--color-accent-gold)] focus:outline-none"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--color-outline-variant)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-ink-muted)]"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => commitEdit(bm.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-[var(--color-primary-container)] px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Save
                      </button>
                    </div>
                  </div>
                ) : bm.note ? (
                  <p className="mt-2 rounded-lg bg-[var(--color-paper-container-low)] px-2.5 py-2 text-xs leading-relaxed text-[var(--color-ink)]">
                    {bm.note}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </BottomSheet>
  );
}
