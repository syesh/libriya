"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

/**
 * Accessible modal built on the native <dialog> element with showModal(),
 * native Esc/top-layer/focus-return support, adaptive dark mode, and Safari light-dismiss fallback.
 */
export default function Modal({
  open,
  onClose,
  title,
  hideTitle = false,
  maxWidthClass = "max-w-md",
  allowLightDismiss = true,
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
      {...(allowLightDismiss ? { closedby: "any" } : {})}
      className={`m-auto w-[calc(100%-2rem)] ${maxWidthClass} max-h-[88dvh] overflow-y-auto rounded-2xl border border-[var(--color-outline-variant)] bg-[var(--color-surface-elevated)] p-6 text-[var(--color-ink)] shadow-2xl open:flex open:flex-col`}
    >
      <div className="flex items-start justify-between gap-4">
        <h1
          id={titleId}
          className={
            hideTitle
              ? "sr-only"
              : "font-serif text-lg font-bold text-[var(--color-ink)]"
          }
        >
          {title}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label={`Close ${title}`}
          className="ml-auto flex h-8 w-8 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container)] hover:text-[var(--color-ink)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-gold)]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className={hideTitle ? "" : "mt-4"}>{children}</div>
    </dialog>
  );
}
