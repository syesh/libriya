"use client";

import { Clock, Flame, Target, Trophy } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";

const GOAL_OPTIONS = [10, 20, 30, 45, 60];

export default function ReadingStatsCard({ finishedCount }) {
  const {
    readingStats,
    todayMinutes,
    readingStreak,
    totalMinutesRead,
    setDailyGoalMinutes,
  } = useLibrary();

  const goal = readingStats.dailyGoalMinutes || 20;
  const pct = Math.min(100, Math.round((todayMinutes / goal) * 100));
  const goalReached = todayMinutes >= goal;

  return (
    <section
      aria-label="Reading statistics and daily goal"
      className="mb-8 rounded-2xl border border-[var(--color-outline-variant)] bg-[var(--color-surface)] p-5 shadow-2xs"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-[var(--color-accent-gold)]" aria-hidden="true" />
            <h2 className="font-serif text-base font-bold text-[var(--color-ink)]">
              Daily Reading Goal
            </h2>
            {goalReached && (
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                Goal Met!
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            <strong className="text-[var(--color-ink)]">{todayMinutes} min</strong>{" "}
            read today out of your {goal} min daily target
          </p>
        </div>

        {/* Daily Goal Selector */}
        <div className="flex items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold text-[var(--color-ink-muted)]">
            Goal:
          </span>
          {GOAL_OPTIONS.map((mins) => (
            <button
              key={mins}
              type="button"
              aria-pressed={goal === mins}
              onClick={() => setDailyGoalMinutes(mins)}
              className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-bold transition-colors ${
                goal === mins
                  ? "bg-[var(--color-primary-container)] text-white"
                  : "bg-[var(--color-paper-container)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              }`}
            >
              {mins}m
            </button>
          ))}
        </div>
      </div>

      {/* Progress Bar */}
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Daily reading goal progress"
        className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[var(--color-paper-container)]"
      >
        <div
          className={`h-full transition-all duration-500 ${
            goalReached
              ? "bg-emerald-500"
              : "bg-gradient-to-r from-[#c68b3e] to-amber-400"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Stat Highlights */}
      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[var(--color-outline-variant)]/70 pt-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
            <Flame className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-serif text-lg font-bold leading-none text-[var(--color-ink)]">
              {readingStreak}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[var(--color-ink-muted)]">
              Day Streak
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500">
            <Clock className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-serif text-lg font-bold leading-none text-[var(--color-ink)]">
              {totalMinutesRead >= 60
                ? `${(totalMinutesRead / 60).toFixed(1)}h`
                : `${totalMinutesRead}m`}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[var(--color-ink-muted)]">
              Time Read
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
            <Trophy className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-serif text-lg font-bold leading-none text-[var(--color-ink)]">
              {finishedCount}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[var(--color-ink-muted)]">
              Completed
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
