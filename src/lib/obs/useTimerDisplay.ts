import { useCallback, useSyncExternalStore } from "react";
import {
  displayRemainingMs,
  displayStatus,
  type TimerState,
  type TimerStatus,
} from "./timer";

export interface TimerDisplay {
  /** Remaining time rounded up to the whole displayed second. */
  remainingMs: number;
  status: TimerStatus;
}

/**
 * The countdown as it is displayed. The snapshot is the rounded remaining time,
 * so it only changes when the digits change: one render per second, with the
 * tick scheduled on the very boundary the digits flip on. Two clients derive
 * that boundary from the same end time, so they flip together.
 */
export function useTimerDisplay(timer: TimerState): TimerDisplay {
  const endsAt = timer.endsAt;

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (endsAt === null) return () => {};

      let timeout: ReturnType<typeof setTimeout> | null = null;

      const schedule = () => {
        const remaining = endsAt - Date.now();
        if (remaining <= 0) return;
        timeout = setTimeout(
          () => {
            onStoreChange();
            schedule();
          },
          remaining % 1000 || 1000,
        );
      };

      schedule();
      return () => {
        if (timeout !== null) clearTimeout(timeout);
      };
    },
    [endsAt],
  );

  const getSnapshot = useCallback(
    () => displayRemainingMs(timer, Date.now()),
    [timer],
  );

  const remainingMs = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return { remainingMs, status: displayStatus(timer, remainingMs) };
}
