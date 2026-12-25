"use client";

import { CATALOG_CATEGORIES } from "@/lib/bookUtils";

export default function CategoryTabs({ activeTopic, onSelectTopic }) {
  return (
    <div
      role="group"
      aria-label="Filter catalog by category"
      className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0"
    >
      {CATALOG_CATEGORIES.map((cat) => {
        const isActive =
          (!activeTopic && cat.topic === "") || activeTopic === cat.topic;
        return (
          <button
            key={cat.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelectTopic(cat.topic)}
            className={`min-h-[38px] whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
              isActive
                ? "bg-[var(--color-primary-container)] text-white shadow-sm ring-1 ring-amber-300/20"
                : "border border-[var(--color-outline-variant)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:border-[var(--color-accent-gold)]/50 hover:text-[var(--color-ink)]"
            }`}
          >
            {cat.label}
          </button>
        );
      })}
    </div>
  );
}
