"use client";

import { useState } from "react";
import { Bookmark, BookmarkPlus, Check, Feather, Trash2, X } from "lucide-react";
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
      title="Margin Notes & Bookmarks"
      subtitle={`${bookmarks.length} saved in this book`}
      maxWidth="30rem"
    >
      {/* Add Current Passage Form */}
      <form
        onSubmit={handleSaveNew}
        className="mb-5 rounded-xl border border-[var(--color-outline-variant)] bg-[var(--color-paper-container-low)] p-4"
      >
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-primary-scholarly)]">
            <Feather
              className="h-3.5 w-3.5 text-[var(--color-accent-gold)]"
              aria-hidden="true"
            />
            <span>Annotate Current Page</span>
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
          placeholder="Write a margin note or reflection..."
          className="w-full resize-none rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] p-2.5 text-xs text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/60 focus:border-[var(--color-accent-gold)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!currentCfi}
          className="mt-2.5 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--color-primary-container)] text-xs font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)] disabled:opacity-40"
        >
          <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
          <span>Save Bookmark</span>
        </button>
      </form>

      {/* Saved Notes List */}
      {bookmarks.length === 0 ? (
        <div className="py-8 text-center">
          <Bookmark
            className="mx-auto mb-2 h-9 w-9 text-[var(--color-ink-muted)] opacity-40"
            aria-hidden="true"
          />
          <p className="font-serif text-base font-semibold text-[var(--color-primary-scholarly)]">
            No margin notes yet
          </p>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            Mark favorite passages or jot down reflections as you read.
          </p>
        </div>
      ) : (
        <ul className="space-y-3 pb-2">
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
                      <span className="inline-flex items-center rounded-full bg-[var(--color-paper-container)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-primary-scholarly)]">
                        {bm.progressPercent}%
                      </span>
                      <span className="truncate font-serif text-sm font-semibold text-[var(--color-primary-scholarly)]">
                        {bm.chapterTitle || "Saved Page"}
                      </span>
                    </div>
                    {dateStr && (
                      <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                        Saved {dateStr} &middot; Jump to passage
                      </p>
                    )}
                  </button>

                  {/* Distinctive Quill/Feather Edit Trigger + Subtle Delete */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEdit(bm)}
                      aria-label="Edit margin note"
                      className="inline-flex h-7 items-center gap-1 rounded-full border border-[var(--color-accent-gold)]/35 bg-[var(--color-brass-soft)]/45 px-2.5 text-[11px] font-semibold text-[var(--color-accent-gold)] transition-all hover:border-[var(--color-accent-gold)] hover:bg-[var(--color-brass-soft)]/75 active:scale-95"
                    >
                      <Feather className="h-3 w-3" aria-hidden="true" />
                      <span>Revise</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveBookmark(bm.id)}
                      aria-label="Delete bookmark"
                      title="Delete"
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-red-500/10 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="mt-3 space-y-2">
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      className="w-full resize-none rounded-lg border border-[var(--color-accent-gold)]/60 bg-[var(--color-paper-container-low)] p-2.5 text-xs text-[var(--color-ink)] focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--color-outline-variant)] px-2.5 text-[11px] font-semibold text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container)]"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => commitEdit(bm.id)}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[var(--color-primary-container)] px-3 text-[11px] font-semibold text-white hover:bg-[var(--color-primary-hover)]"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Save Note
                      </button>
                    </div>
                  </div>
                ) : bm.note ? (
                  <p className="mt-2.5 border-l-2 border-[var(--color-accent-gold)]/50 bg-[var(--color-paper-container-low)] py-2 pl-3 pr-2.5 font-serif text-xs leading-relaxed text-[var(--color-ink)]">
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
