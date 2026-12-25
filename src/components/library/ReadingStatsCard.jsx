"use client";

import { useLibrary } from "@/context/LibraryContext";

const GOAL_OPTIONS = [15, 20, 30, 45];
const RADIUS = 40;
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
      className="flex flex-col items-start gap-6 rounded-xl border border-[var(--color-outline-variant)]/75 bg-[var(--color-surface)] px-6 py-5 shadow-2xs sm:flex-row sm:items-center sm:gap-8"
    >
      {/* Circular Progress Ring + Encouraging Copy + Goal Selector */}
      <div className="flex items-center gap-5">
        <div
          role="progressbar"
          aria-valuenow={Math.round(ratio * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Daily reading goal: ${todayMinutes} of ${goal} minutes read today`}
          className="relative flex h-24 w-24 shrink-0 items-center justify-center"
        >
          <svg
            aria-hidden="true"
            className="h-24 w-24 -rotate-90"
            viewBox="0 0 96 96"
          >
            <circle
              cx="48"
              cy="48"
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="4.5"
              className="text-[var(--color-paper-container)]"
            />
            <circle
              cx="48"
              cy="48"
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="4.5"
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
            <span className="font-serif text-lg font-semibold leading-none text-[var(--color-primary-scholarly)]">
              {todayMinutes} / {goal}
            </span>
            <span className="mt-0.5 text-[11px] font-medium text-[var(--color-ink-muted)]">
              min
            </span>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="max-w-[210px] text-sm font-medium leading-snug text-[var(--color-primary-scholarly)]">
            {goalReached
              ? "Today\u2019s quiet reading goal reached"
              : `${remaining} ${remaining === 1 ? "minute" : "minutes"} left to reach today\u2019s quiet goal`}
          </p>

          <div
            role="group"
            aria-label="Choose daily reading goal"
            className="flex items-center gap-1.5"
          >
            {GOAL_OPTIONS.map((mins) => {
              const active = goal === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDailyGoalMinutes(mins)}
                  className={`rounded-full px-2.5 py-1 text-xs transition-colors ${
                    active
                      ? "bg-[var(--color-accent-gold)] font-semibold text-white"
                      : "bg-[var(--color-paper-container-low)] font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-primary-scholarly)]"
                  }`}
                >
                  {mins}m
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Vertical Hairline Divider */}
      <div
        aria-hidden="true"
        className="hidden h-16 w-px shrink-0 bg-[var(--color-outline-variant)]/70 sm:block"
      />

      {/* 3 Calm Editorial Metrics */}
      <div className="grid w-full grid-cols-3 gap-5 sm:w-auto sm:gap-6">
        <div>
          <p className="font-serif text-2xl font-semibold leading-none text-[var(--color-primary-scholarly)]">
            {readingStreak}
          </p>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            Day Streak
          </p>
        </div>

        <div>
          <p className="font-serif text-2xl font-semibold leading-none text-[var(--color-primary-scholarly)]">
            {totalMinutesRead >= 60
              ? `${(totalMinutesRead / 60).toFixed(1)}h`
              : `${totalMinutesRead}m`}
          </p>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            Total Read
          </p>
        </div>

        <div>
          <p className="font-serif text-2xl font-semibold leading-none text-[var(--color-sage)]">
            {finishedCount}
          </p>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            Completed
          </p>
        </div>
      </div>
    </section>
  );
}
