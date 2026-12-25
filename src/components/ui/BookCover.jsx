"use client";

import { useMemo, useState } from "react";
import { BookOpen } from "lucide-react";
import { buildCoverCandidates } from "@/lib/bookUtils";

export default function BookCover({
  src,
  bookId,
  title,
  author,
  className = "",
  priority = false,
}) {
  const candidates = useMemo(
    () => buildCoverCandidates(src, bookId),
    [src, bookId]
  );
  const candidatesKey = candidates.join("|");
  const [prevKey, setPrevKey] = useState(candidatesKey);
  const [attemptIndex, setAttemptIndex] = useState(0);

  if (candidatesKey !== prevKey) {
    setPrevKey(candidatesKey);
    setAttemptIndex(0);
  }

  const activeSrc = candidates[attemptIndex];

  if (!activeSrc) {
    return (
      <div
        className={`relative flex h-full w-full flex-col items-center justify-between bg-[#14253b] p-4 text-center text-[#f6f3ed] ${className}`}
      >
        {/* Subtle debossed brass inner archival frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 rounded-xs border border-[#d6b078]/35"
        />
        <BookOpen
          className="relative mt-2 h-5 w-5 text-[#d6b078]/85"
          aria-hidden="true"
        />
        <div className="relative px-1.5">
          <span className="block font-serif text-sm font-semibold leading-snug line-clamp-3">
            {title}
          </span>
          {author && (
            <span className="mt-1.5 block font-sans text-[11px] text-[#f6f3ed]/70 line-clamp-1">
              {author}
            </span>
          )}
        </div>
        <span
          aria-hidden="true"
          className="relative mb-1 font-mono text-[9px] uppercase tracking-[0.2em] text-[#d6b078]/70"
        >
          Libriya
        </span>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-[var(--color-paper-container)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={activeSrc}
        alt={`Cover of ${title}`}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        onError={() => setAttemptIndex((idx) => idx + 1)}
        className={`h-full w-full object-cover ${className}`}
      />
    </div>
  );
}
