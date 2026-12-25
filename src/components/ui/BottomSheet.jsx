"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

/**
 * Mobile-first Bottom Sheet (slides up on phones) that adapts into a centered dialog on >= sm screens.
 * Built on native <dialog showModal()> with Esc, focus management, top-layer rendering, and Safari light-dismiss fallback.
 */
export default function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = "30rem",
  allowLightDismiss = true,
  headerAction,
  children,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onCloseRef.current();
    };

    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, []);

  // Fallback for browsers without native `closedby="any"` (e.g., Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !allowLightDismiss) return;
    if (
      typeof HTMLDialogElement !== "undefined" &&
      "closedBy" in HTMLDialogElement.prototype
    ) {
      return;
    }

    let pressedOutside = false;
    const isOutside = (e) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const handlePointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, [allowLightDismiss]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      style={{ "--sheet-max-width": maxWidth }}
      {...(allowLightDismiss ? { closedby: "any" } : {})}
      className="libriya-sheet overflow-hidden border border-[var(--color-outline-variant)] bg-[var(--color-surface-elevated)] text-[var(--color-ink)] shadow-2xl open:flex open:flex-col"
    >
      {/* Mobile grab handle */}
      <div
        aria-hidden="true"
        className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-[var(--color-outline-variant)] sm:hidden"
      />

      {/* Sticky Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--color-outline-variant)] px-5 pb-3.5 pt-3.5 sm:pt-5">
        <div className="min-w-0">
          <h1
            id={titleId}
            className="truncate font-serif text-base font-bold text-[var(--color-ink)] sm:text-lg"
          >
            {title}
          </h1>
          {subtitle && (
            <p className="mt-0.5 truncate text-xs text-[var(--color-ink-muted)]">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {headerAction}
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={`Close ${title}`}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container)] hover:text-[var(--color-ink)] transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 pt-4">{children}</div>
    </dialog>
  );
}
