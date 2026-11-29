import { useSyncExternalStore } from "react";

/**
 * The wall clock, truncated to the second and updated exactly on second
 * boundaries. The snapshot only changes once per second, so a component using
 * this renders once per second — never in between.
 */
const subscribers = new Set<() => void>();
let timeout: ReturnType<typeof setTimeout> | null = null;

function quantize(time: number): number {
  return Math.floor(time / 1000) * 1000;
}

let snapshot = quantize(Date.now());

function schedule() {
  if (timeout !== null) return;
  // Wake up right on the next second boundary, in every client at once.
  timeout = setTimeout(tick, 1000 - (Date.now() % 1000));
}

function tick() {
  timeout = null;
  if (subscribers.size === 0) return;

  const next = quantize(Date.now());
  if (next !== snapshot) {
    snapshot = next;
    for (const notify of subscribers) notify();
  }
  schedule();
}

function subscribe(listener: () => void): () => void {
  // First subscriber: never hand out a snapshot from a previous page state.
  if (subscribers.size === 0) snapshot = quantize(Date.now());
  subscribers.add(listener);
  schedule();

  return () => {
    subscribers.delete(listener);
    if (subscribers.size === 0 && timeout !== null) {
      clearTimeout(timeout);
      timeout = null;
    }
  };
}

function getSnapshot(): number {
  return snapshot;
}

/** Current time in epoch ms, truncated to the second. */
export function useSecondNow(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
