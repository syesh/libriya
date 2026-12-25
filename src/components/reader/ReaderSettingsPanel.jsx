"use client";

import {
  BookOpen,
  Moon,
  RotateCcw,
  ScrollText,
  Sparkles,
  Sun,
  Type,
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
      title="Appearance & Layout"
      maxWidth="26rem"
      headerAction={
        <button
          type="button"
          onClick={onReset}
          aria-label="Reset appearance to defaults"
          className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container)] hover:text-[var(--color-ink)] transition-colors"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>
      }
    >
      <div className="space-y-5 pb-2 text-xs">
        {/* Reading Layout Mode */}
        <fieldset>
          <legend className="mb-2 font-semibold text-[var(--color-ink-muted)]">
            Reading Layout
          </legend>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              aria-pressed={settings.flowMode === "scrolled"}
              onClick={() => onFlowModeChange("scrolled")}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 p-2.5 font-semibold transition-all ${
                settings.flowMode === "scrolled"
                  ? "border-[var(--color-accent-gold)] bg-[var(--color-paper-container)] text-[var(--color-ink)]"
                  : "border-[var(--color-outline-variant)] text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container-low)]"
              }`}
            >
              <ScrollText className="h-4 w-4" aria-hidden="true" />
              <span>Vertical Scroll</span>
            </button>

            <button
              type="button"
              aria-pressed={settings.flowMode === "paginated"}
              onClick={() => onFlowModeChange("paginated")}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 p-2.5 font-semibold transition-all ${
                settings.flowMode === "paginated"
                  ? "border-[var(--color-accent-gold)] bg-[var(--color-paper-container)] text-[var(--color-ink)]"
                  : "border-[var(--color-outline-variant)] text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container-low)]"
              }`}
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Page Cards</span>
            </button>
          </div>
        </fieldset>

        {/* Reader Page Theme */}
        <fieldset>
          <legend className="mb-2 font-semibold text-[var(--color-ink-muted)]">
            Reading Theme
          </legend>
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              aria-pressed={settings.theme === "light"}
              onClick={() => onThemeChange("light")}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border-2 bg-[#FAF7F2] p-2 font-semibold text-[#161A23] transition-all ${
                settings.theme === "light"
                  ? "border-[var(--color-accent-gold)] ring-2 ring-[var(--color-accent-gold)]/25"
                  : "border-gray-300 opacity-85 hover:opacity-100"
              }`}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Paper</span>
            </button>

            <button
              type="button"
              aria-pressed={settings.theme === "sepia"}
              onClick={() => onThemeChange("sepia")}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border-2 bg-[#F4ECD8] p-2 font-semibold text-[#5B4636] transition-all ${
                settings.theme === "sepia"
                  ? "border-[var(--color-accent-gold)] ring-2 ring-[var(--color-accent-gold)]/25"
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
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border-2 bg-[#141619] p-2 font-semibold text-[#E4E6EB] transition-all ${
                settings.theme === "dark"
                  ? "border-[var(--color-accent-gold)] ring-2 ring-[var(--color-accent-gold)]/25"
                  : "border-gray-700 opacity-85 hover:opacity-100"
              }`}
            >
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Night</span>
            </button>
          </div>
        </fieldset>

        {/* Typography */}
        <fieldset>
          <legend className="mb-2 font-semibold text-[var(--color-ink-muted)]">
            Typography
          </legend>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { id: "serif", label: "Serif", cls: "font-serif" },
              { id: "sans", label: "Sans", cls: "font-sans" },
              { id: "mono", label: "Mono", cls: "font-mono" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={settings.fontFamily === opt.id}
                onClick={() => onFontFamilyChange(opt.id)}
                className={`min-h-[44px] rounded-xl border-2 p-2 text-center font-semibold transition-all ${opt.cls} ${
                  settings.fontFamily === opt.id
                    ? "border-[var(--color-accent-gold)] bg-[var(--color-paper-container)] text-[var(--color-ink)]"
                    : "border-[var(--color-outline-variant)] text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container-low)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>

        {/* Text Size & Line Spacing Side-by-Side */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block font-semibold text-[var(--color-ink-muted)]">
              Text Size
            </span>
            <div className="flex items-center justify-between rounded-xl border border-[var(--color-outline-variant)] bg-[var(--color-paper-container-low)] p-1.5">
              <button
                type="button"
                onClick={() => onAdjustFontSize(-1)}
                disabled={settings.fontSize <= 14}
                aria-label="Decrease text size"
                className="flex h-10 w-12 items-center justify-center rounded-lg bg-[var(--color-surface)] font-bold text-[var(--color-ink)] shadow-xs hover:opacity-90 disabled:opacity-30"
              >
                <Type className="h-3 w-3" aria-hidden="true" />
                <span className="ml-0.5 text-[10px]">-</span>
              </button>
              <span className="font-mono text-xs font-bold text-[var(--color-ink)]">
                {settings.fontSize}px
              </span>
              <button
                type="button"
                onClick={() => onAdjustFontSize(1)}
                disabled={settings.fontSize >= 24}
                aria-label="Increase text size"
                className="flex h-10 w-12 items-center justify-center rounded-lg bg-[var(--color-surface)] font-bold text-[var(--color-ink)] shadow-xs hover:opacity-90 disabled:opacity-30"
              >
                <Type className="h-4 w-4" aria-hidden="true" />
                <span className="ml-0.5 text-[10px]">+</span>
              </button>
            </div>
          </div>

          <div>
            <span className="mb-1.5 block font-semibold text-[var(--color-ink-muted)]">
              Line Spacing
            </span>
            <div className="flex items-center justify-between rounded-xl border border-[var(--color-outline-variant)] bg-[var(--color-paper-container-low)] p-1.5">
              <button
                type="button"
                onClick={() => onAdjustLineHeight(-0.1)}
                disabled={settings.lineHeight <= 1.4}
                aria-label="Decrease line spacing"
                className="flex h-10 w-12 items-center justify-center rounded-lg bg-[var(--color-surface)] text-base font-bold text-[var(--color-ink)] shadow-xs hover:opacity-90 disabled:opacity-30"
              >
                &minus;
              </button>
              <span className="font-mono text-xs font-bold text-[var(--color-ink)]">
                {settings.lineHeight.toFixed(1)}
              </span>
              <button
                type="button"
                onClick={() => onAdjustLineHeight(0.1)}
                disabled={settings.lineHeight >= 2.2}
                aria-label="Increase line spacing"
                className="flex h-10 w-12 items-center justify-center rounded-lg bg-[var(--color-surface)] text-base font-bold text-[var(--color-ink)] shadow-xs hover:opacity-90 disabled:opacity-30"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
