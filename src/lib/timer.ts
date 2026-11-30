import { isRecord, isNonNegativeNumber } from "./validation.ts";

export type ClockMode = "clock" | "timer";

export type TimerStatus = "idle" | "running" | "paused" | "done";

// Running timers use an absolute deadline so reloads and clients stay in sync.
export type TimerState = {
  durationMs: number;
  endsAt: number | null;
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
  return displayStatus(timer, timerRemaining(timer, now));
}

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

export function resetTimer(timer: TimerState): TimerState {
  return { ...timer, endsAt: null, remainingMs: timer.durationMs };
}

export function setTimerDuration(
  timer: TimerState,
  durationMs: number,
): TimerState {
  const duration = isNonNegativeNumber(durationMs) ? Math.round(durationMs) : 0;
  return {
    ...timer,
    durationMs: duration,
    endsAt: null,
    remainingMs: duration,
  };
}

export function parseTimerState(value: unknown): TimerState {
  if (!isRecord(value)) return DEFAULT_TIMER;
  const data = value;

  const durationMs = isNonNegativeNumber(data.durationMs)
    ? data.durationMs
    : DEFAULT_TIMER.durationMs;
  const remainingMs = isNonNegativeNumber(data.remainingMs)
    ? data.remainingMs
    : durationMs;

  return {
    durationMs,
    endsAt: isNonNegativeNumber(data.endsAt) ? data.endsAt : null,
    remainingMs,
  };
}

export function displayRemainingMs(timer: TimerState, now: number): number {
  return Math.ceil(timerRemaining(timer, now) / 1000) * 1000;
}

export function displayStatus(
  timer: TimerState,
  remainingMs: number,
): TimerStatus {
  if (remainingMs <= 0) return "done";
  if (timer.endsAt !== null) return "running";
  return timer.remainingMs >= timer.durationMs ? "idle" : "paused";
}

const pad = (value: number) => String(value).padStart(2, "0");

export function formatClock(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds(),
  )}`;
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}
