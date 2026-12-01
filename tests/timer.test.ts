import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_TIMER,
  startTimer,
  pauseTimer,
  resetTimer,
  setTimerDuration,
  timerRemaining,
  timerStatus,
  displayRemainingMs,
  displayStatus,
  formatCountdown,
  formatClock,
  parseTimerState,
} from "../src/lib/timer.ts";

test("countdown starts, pauses, resumes and resets without losing elapsed time", () => {
  const timer = setTimerDuration(DEFAULT_TIMER, 10_000);
  const running = startTimer(timer, 1_000);
  assert.equal(running.endsAt, 11_000);
  assert.equal(timerRemaining(running, 3_500), 7_500);
  const paused = pauseTimer(running, 3_500);
  assert.equal(paused.endsAt, null);
  assert.equal(timerRemaining(paused, 100_000), 7_500);
  assert.equal(timerStatus(paused, 100_000), "paused");
  const resumed = startTimer(paused, 100_000);
  assert.equal(resumed.endsAt, 107_500);
  assert.deepEqual(resetTimer(resumed), timer);
  assert.deepEqual(timer, {
    durationMs: 10_000,
    remainingMs: 10_000,
    endsAt: null,
  });
});

test("finished timers stay at zero until reset", () => {
  const running = startTimer(setTimerDuration(DEFAULT_TIMER, 1_000), 100);
  assert.equal(timerRemaining(running, 1_100), 0);
  assert.equal(timerRemaining(running, 10_000), 0);
  assert.equal(timerStatus(running, 1_100), "done");
  assert.equal(startTimer(running, 2_000), running);
});

test("display rounds up only at digit boundaries", () => {
  const running = startTimer(setTimerDuration(DEFAULT_TIMER, 2_000), 150);
  for (const [now, expected] of [
    [150, 2_000],
    [1_149, 2_000],
    [1_150, 1_000],
    [2_149, 1_000],
    [2_150, 0],
  ]) {
    assert.equal(displayRemainingMs(running, now), expected);
  }
  const paused = pauseTimer(
    startTimer(setTimerDuration(DEFAULT_TIMER, 5_500), 0),
    400,
  );
  assert.equal(
    displayStatus(paused, displayRemainingMs(paused, 400)),
    "paused",
  );
});

test("stored timer values reject arrays and non-finite numbers", () => {
  assert.deepEqual(parseTimerState([]), DEFAULT_TIMER);
  assert.deepEqual(
    parseTimerState({
      durationMs: Infinity,
      remainingMs: NaN,
      endsAt: Infinity,
    }),
    DEFAULT_TIMER,
  );
  assert.deepEqual(parseTimerState({ durationMs: 1_000 }), {
    durationMs: 1_000,
    remainingMs: 1_000,
    endsAt: null,
  });
  assert.equal(setTimerDuration(DEFAULT_TIMER, NaN).durationMs, 0);
});

test("clock and countdown formatting", () => {
  assert.equal(formatClock(new Date(2026, 0, 1, 9, 4, 7)), "09:04:07");
  for (const [ms, expected] of [
    [0, "00:00"],
    [-1, "00:00"],
    [1, "00:01"],
    [60_000, "01:00"],
    [3_661_000, "1:01:01"],
  ] as const) {
    assert.equal(formatCountdown(ms), expected);
  }
});
