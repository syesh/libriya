"use client";

import {
  BookOpen,
  Moon,
  RotateCcw,
  ScrollText,
  Sparkles,
  Sun,
} from "lucide-react";
import BottomSheet from "@/components/ui/BottomSheet";

export default function ReaderSettingsPanel({
  open,
  settings,
  onClose,
  onThemeChange,
  onFontFamilyChange,
  onFlowModeChange,
  onAdjustFontSize,
  onAdjustLineHeight,
  onReset,
}) {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Typography & Paper"
      maxWidth="26rem"
      headerAction={
        <button
          type="button"
          onClick={onReset}
          aria-label="Reset typography to defaults"
          title="Reset defaults"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container)] hover:text-[var(--color-primary-scholarly)] transition-colors"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>
      }
    >
      <div className="space-y-5 pb-2 text-xs">
        {/* Reading Surface Theme */}
        <fieldset>
          <legend className="mb-2 font-semibold uppercase tracking-wider text-[11px] text-[var(--color-ink-muted)]">
            Reading Surface
          </legend>
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              aria-pressed={settings.theme === "light"}
              onClick={() => onThemeChange("light")}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border-2 bg-[#FDFBF7] p-2 font-semibold text-[#1D1C19] transition-all ${
                settings.theme === "light"
                  ? "border-[var(--color-accent-gold)] shadow-xs"
                  : "border-[#dcd8ce] opacity-85 hover:opacity-100"
              }`}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Paper</span>
            </button>

            <button
              type="button"
              aria-pressed={settings.theme === "sepia"}
              onClick={() => onThemeChange("sepia")}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border-2 bg-[#F7F0E0] p-2 font-semibold text-[#4A3728] transition-all ${
                settings.theme === "sepia"
                  ? "border-[var(--color-accent-gold)] shadow-xs"
                  : "border-[#d8cbb0] opacity-85 hover:opacity-100"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sepia</span>
            </button>

            <button
              type="button"
              aria-pressed={settings.theme === "dark"}
              onClick={() => onThemeChange("dark")}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border-2 bg-[#16181E] p-2 font-semibold text-[#E6E2DA] transition-all ${
                settings.theme === "dark"
                  ? "border-[var(--color-accent-gold)] shadow-xs"
                  : "border-[#2a3140] opacity-85 hover:opacity-100"
              }`}
            >
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Night</span>
            </button>
          </div>
        </fieldset>

        {/* Typeface */}
        <fieldset>
          <legend className="mb-2 font-semibold uppercase tracking-wider text-[11px] text-[var(--color-ink-muted)]">
            Typeface
          </legend>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { id: "serif", label: "Book Serif", cls: "font-serif" },
              { id: "sans", label: "Clean Sans", cls: "font-sans" },
              { id: "mono", label: "Mono", cls: "font-mono" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={settings.fontFamily === opt.id}
                onClick={() => onFontFamilyChange(opt.id)}
                className={`min-h-[42px] rounded-lg border p-2 text-center font-semibold transition-all ${opt.cls} ${
                  settings.fontFamily === opt.id
                    ? "border-[var(--color-accent-gold)] bg-[var(--color-paper-container)] text-[var(--color-primary-scholarly)]"
                    : "border-[var(--color-outline-variant)] text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container-low)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>

        {/* Text Size & Line Spacing */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
              <span>Text Size</span>
              <span className="font-mono text-[var(--color-ink)]">
                {settings.fontSize}px
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onAdjustFontSize(-1)}
                disabled={settings.fontSize <= 14}
                aria-label="Decrease text size"
                className="flex h-10 items-center justify-center rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] font-serif text-xs font-semibold text-[var(--color-primary-scholarly)] hover:bg-[var(--color-paper-container)] disabled:opacity-30"
              >
                A&minus;
              </button>
              <button
                type="button"
                onClick={() => onAdjustFontSize(1)}
                disabled={settings.fontSize >= 24}
                aria-label="Increase text size"
                className="flex h-10 items-center justify-center rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] font-serif text-base font-semibold text-[var(--color-primary-scholarly)] hover:bg-[var(--color-paper-container)] disabled:opacity-30"
              >
                A+
              </button>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
              <span>Line Spacing</span>
              <span className="font-mono text-[var(--color-ink)]">
                {settings.lineHeight.toFixed(1)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onAdjustLineHeight(-0.1)}
                disabled={settings.lineHeight <= 1.4}
                aria-label="Decrease line spacing"
                className="flex h-10 items-center justify-center rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] text-sm font-semibold text-[var(--color-primary-scholarly)] hover:bg-[var(--color-paper-container)] disabled:opacity-30"
              >
                Tighter
              </button>
              <button
                type="button"
                onClick={() => onAdjustLineHeight(0.1)}
                disabled={settings.lineHeight >= 2.2}
                aria-label="Increase line spacing"
                className="flex h-10 items-center justify-center rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] text-sm font-semibold text-[var(--color-primary-scholarly)] hover:bg-[var(--color-paper-container)] disabled:opacity-30"
              >
                Airier
              </button>
            </div>
          </div>
        </div>

        {/* Reading Layout */}
        <fieldset>
          <legend className="mb-2 font-semibold uppercase tracking-wider text-[11px] text-[var(--color-ink-muted)]">
            Reading Flow
          </legend>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              aria-pressed={settings.flowMode === "paginated"}
              onClick={() => onFlowModeChange("paginated")}
              className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg border p-2 font-semibold transition-all ${
                settings.flowMode === "paginated"
                  ? "border-[var(--color-accent-gold)] bg-[var(--color-paper-container)] text-[var(--color-primary-scholarly)]"
                  : "border-[var(--color-outline-variant)] text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container-low)]"
              }`}
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Book Pages</span>
            </button>

            <button
              type="button"
              aria-pressed={settings.flowMode === "scrolled"}
              onClick={() => onFlowModeChange("scrolled")}
              className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg border p-2 font-semibold transition-all ${
                settings.flowMode === "scrolled"
                  ? "border-[var(--color-accent-gold)] bg-[var(--color-paper-container)] text-[var(--color-primary-scholarly)]"
                  : "border-[var(--color-outline-variant)] text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container-low)]"
              }`}
            >
              <ScrollText className="h-4 w-4" aria-hidden="true" />
              <span>Continuous Scroll</span>
            </button>
          </div>
        </fieldset>
      </div>
    </BottomSheet>
  );
}
