/** What the overlay clock shows. */
export type ClockMode = "clock" | "timer";

export type TimerStatus = "idle" | "running" | "paused" | "done";

/**
 * A wall-clock countdown. While it runs, the end time is the truth: every
 * client derives the same display from it, and it survives reloads.
 */
export type TimerState = {
  /** Configured countdown length in milliseconds. */
  durationMs: number;
  /** Epoch ms at which it reaches zero; null when it is not running. */
  endsAt: number | null;
  /** Milliseconds left while it is not running. */
  remainingMs: number;
};

export const DEFAULT_TIMER: TimerState = {
  durationMs: 5 * 60_000,
  endsAt: null,
  remainingMs: 5 * 60_000,
};

export function timerRemaining(timer: TimerState, now: number): number {
  if (timer.endsAt === null) return timer.remainingMs;
  return Math.max(0, timer.endsAt - now);
}

export function timerStatus(timer: TimerState, now: number): TimerStatus {
  if (timer.endsAt !== null) return timer.endsAt > now ? "running" : "done";
  if (timer.remainingMs <= 0) return "done";
  if (timer.remainingMs >= timer.durationMs) return "idle";
  return "paused";
}

/** Start or resume; a finished timer has to be reset or set again first. */
export function startTimer(timer: TimerState, now: number): TimerState {
  const remaining = timerRemaining(timer, now);
  if (remaining <= 0) return timer;
  return { ...timer, endsAt: now + remaining };
}

export function pauseTimer(timer: TimerState, now: number): TimerState {
  if (timer.endsAt === null) return timer;
  return {
    ...timer,
    endsAt: null,
    remainingMs: Math.max(0, timer.endsAt - now),
  };
}

/** Back to the configured length, stopped. */
export function resetTimer(timer: TimerState): TimerState {
  return { ...timer, endsAt: null, remainingMs: timer.durationMs };
}

/** Give the timer a new length; this always stops it. */
export function setTimerDuration(
  timer: TimerState,
  durationMs: number,
): TimerState {
  const duration = Math.max(0, Math.round(durationMs));
  return {
    ...timer,
    durationMs: duration,
    endsAt: null,
    remainingMs: duration,
  };
}

/** Tolerant parse of what another client (or an older version) stored. */
export function parseTimerState(value: unknown): TimerState {
  if (typeof value !== "object" || value === null) return DEFAULT_TIMER;
  const data = value as Record<string, unknown>;

  const durationMs =
    typeof data.durationMs === "number" && data.durationMs >= 0
      ? data.durationMs
      : DEFAULT_TIMER.durationMs;
  const remainingMs =
    typeof data.remainingMs === "number" && data.remainingMs >= 0
      ? data.remainingMs
      : durationMs;

  return {
    durationMs,
    endsAt: typeof data.endsAt === "number" ? data.endsAt : null,
    remainingMs,
  };
}

/**
 * Remaining time rounded up to the whole second that is displayed, so it only
 * changes when the digits do.
 */
export function displayRemainingMs(timer: TimerState, now: number): number {
  return Math.ceil(timerRemaining(timer, now) / 1000) * 1000;
}

/** Status for an already rounded remaining value; no clock access involved. */
export function displayStatus(
  timer: TimerState,
  remainingMs: number,
): TimerStatus {
  if (remainingMs <= 0) return "done";
  if (timer.endsAt !== null) return "running";
  return remainingMs >= timer.durationMs ? "idle" : "paused";
}

const pad = (value: number) => String(value).padStart(2, "0");

/** Wall clock, e.g. 09:41:07. */
export function formatClock(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds(),
  )}`;
}

/** Countdown, e.g. 04:59 or 1:04:59. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}
