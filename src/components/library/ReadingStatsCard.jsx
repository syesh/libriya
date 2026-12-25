"use client";

import { useLibrary } from "@/context/LibraryContext";

const GOAL_OPTIONS = [15, 20, 30, 45];
const RADIUS = 38;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function ReadingStatsCard({ finishedCount }) {
  const {
    readingStats,
    todayMinutes,
    readingStreak,
    totalMinutesRead,
    setDailyGoalMinutes,
  } = useLibrary();

  const goal = readingStats.dailyGoalMinutes || 20;
  const ratio = Math.min(todayMinutes / goal, 1);
  const dashOffset = CIRCUMFERENCE * (1 - ratio);
  const remaining = Math.max(goal - todayMinutes, 0);
  const goalReached = remaining === 0;

  return (
    <section
      aria-label="Daily reading goal and reading summary"
      className="w-full rounded-xl border border-[var(--color-outline-variant)]/80 bg-[var(--color-surface)] p-4 shadow-2xs sm:px-6 sm:py-5 lg:w-auto"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
        {/* Top / Left: Progress Ring + Goal Message + Goal Selector */}
        <div className="flex flex-col items-center gap-4 text-center min-[420px]:flex-row min-[420px]:text-left sm:flex-row sm:items-center sm:gap-5 sm:text-left">
          <div
            role="progressbar"
            aria-valuenow={Math.round(ratio * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Daily reading goal: ${todayMinutes} of ${goal} minutes read today`}
            className="relative flex h-[88px] w-[88px] shrink-0 items-center justify-center sm:h-24 sm:w-24"
          >
            <svg
              aria-hidden="true"
              className="h-full w-full -rotate-90"
              viewBox="0 0 92 92"
            >
              <circle
                cx="46"
                cy="46"
                r={RADIUS}
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                className="text-[var(--color-paper-container)]"
              />
              <circle
                cx="46"
                cy="46"
                r={RADIUS}
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
                className={`transition-all duration-500 ease-out ${
                  goalReached
                    ? "text-[var(--color-sage)]"
                    : "text-[var(--color-accent-gold)]"
                }`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-serif text-base font-semibold leading-none tabular-nums text-[var(--color-primary-scholarly)] sm:text-lg">
                {todayMinutes}/{goal}
              </span>
              <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                min
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-accent-gold)]">
                Daily Reading Goal
              </p>
              <p className="mt-0.5 text-sm font-medium leading-snug text-[var(--color-primary-scholarly)] sm:max-w-[220px]">
                {goalReached
                  ? "Today\u2019s quiet reading goal reached"
                  : `${remaining} ${remaining === 1 ? "minute" : "minutes"} left for today`}
              </p>
            </div>

            <div
              role="group"
              aria-label="Choose daily reading goal"
              className="flex flex-wrap items-center justify-center gap-1.5 min-[420px]:justify-start sm:justify-start"
            >
              {GOAL_OPTIONS.map((mins) => {
                const active = goal === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDailyGoalMinutes(mins)}
                    className={`min-h-[32px] min-w-[44px] rounded-full px-3 py-1 text-xs transition-colors ${
                      active
                        ? "bg-[var(--color-accent-gold)] font-semibold text-white shadow-2xs"
                        : "border border-[var(--color-outline-variant)]/70 bg-[var(--color-paper-container-low)] font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-primary-scholarly)]"
                    }`}
                  >
                    {mins}m
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Responsive Divider: Horizontal on Mobile, Vertical on >= sm */}
        <div
          aria-hidden="true"
          className="h-px w-full bg-[var(--color-outline-variant)]/70 sm:h-16 sm:w-px sm:shrink-0"
        />

        {/* 3 Balanced Editorial Metrics */}
        <div className="grid w-full grid-cols-3 divide-x divide-[var(--color-outline-variant)]/60 text-center sm:w-auto sm:divide-x-0 sm:gap-6 sm:text-left">
          <div className="px-2 sm:px-0">
            <p className="font-serif text-xl font-semibold leading-none tabular-nums text-[var(--color-primary-scholarly)] sm:text-2xl">
              {readingStreak}
            </p>
            <p className="mt-1.5 text-[11px] font-medium text-[var(--color-ink-muted)] sm:text-xs">
              Day Streak
            </p>
          </div>

          <div className="px-2 sm:px-0">
            <p className="font-serif text-xl font-semibold leading-none tabular-nums text-[var(--color-primary-scholarly)] sm:text-2xl">
              {totalMinutesRead >= 60
                ? `${(totalMinutesRead / 60).toFixed(1)}h`
                : `${totalMinutesRead}m`}
            </p>
            <p className="mt-1.5 text-[11px] font-medium text-[var(--color-ink-muted)] sm:text-xs">
              Total Read
            </p>
          </div>

          <div className="px-2 sm:px-0">
            <p className="font-serif text-xl font-semibold leading-none tabular-nums text-[var(--color-sage)] sm:text-2xl">
              {finishedCount}
            </p>
            <p className="mt-1.5 text-[11px] font-medium text-[var(--color-ink-muted)] sm:text-xs">
              Completed
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
