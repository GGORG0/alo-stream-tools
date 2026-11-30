import {
  Badge,
  Button,
  Card,
  Group,
  NumberInput,
  SegmentedControl,
  Stack,
  Text,
} from "@mantine/core";
import { useState } from "react";
import { useOverlayState } from "../lib/useOverlayState.ts";
import { useSecondNow } from "../lib/useSecondNow.ts";
import { useTimerDisplay } from "../lib/useTimerDisplay.ts";
import {
  formatClock,
  formatCountdown,
  pauseTimer,
  resetTimer,
  setTimerDuration,
  startTimer,
  timerStatus,
  type TimerStatus,
} from "../lib/timer.ts";

const STATUS_COLOR: Record<TimerStatus, string> = {
  idle: "gray",
  running: "green",
  paused: "yellow",
  done: "red",
};

interface DurationDraft {
  minutes: number;
  seconds: number;
}

export default function ClockSection() {
  const { state, update } = useOverlayState();
  const now = useSecondNow();
  const { mode, timer } = state;

  const { remainingMs, status } = useTimerDisplay(timer);
  const running = status === "running";

  const [draft, setDraft] = useState<DurationDraft | null>(null);
  const minutes = draft?.minutes ?? Math.floor(timer.durationMs / 60_000);
  const seconds =
    draft?.seconds ?? Math.floor((timer.durationMs % 60_000) / 1000);

  const applyDuration = async () => {
    const saved = await update((current) => ({
      timer: setTimerDuration(current.timer, (minutes * 60 + seconds) * 1000),
    }));
    if (saved) setDraft((current) => (current === draft ? null : current));
  };

  const toggleRunning = () => {
    void update((current) => {
      const now = Date.now();
      return {
        timer:
          timerStatus(current.timer, now) === "running"
            ? pauseTimer(current.timer, now)
            : startTimer(current.timer, now),
      };
    });
  };

  return (
    <Card withBorder padding="lg">
      <Stack gap="md">
        <Group justify="space-between">
          <Text fw={600}>Clock</Text>
          <SegmentedControl
            size="xs"
            value={mode}
            onChange={(value) =>
              void update({ mode: value === "timer" ? "timer" : "clock" })
            }
            data={[
              { value: "clock", label: "Clock" },
              { value: "timer", label: "Timer" },
            ]}
          />
        </Group>

        <Group justify="space-between" align="flex-end" wrap="nowrap">
          <Text
            ff="monospace"
            fz={36}
            fw={700}
            lh={1.1}
            c={mode === "timer" && status === "done" ? "red" : undefined}
          >
            {mode === "timer"
              ? formatCountdown(remainingMs)
              : formatClock(new Date(now))}
          </Text>
          {mode === "timer" && (
            <Badge variant="light" color={STATUS_COLOR[status]}>
              {status}
            </Badge>
          )}
        </Group>

        {mode === "timer" && (
          <>
            <Group grow align="flex-end">
              <NumberInput
                label="Minutes"
                min={0}
                max={599}
                allowNegative={false}
                allowDecimal={false}
                value={minutes}
                onChange={(value) =>
                  setDraft({
                    minutes: Math.min(599, Math.max(0, Number(value) || 0)),
                    seconds,
                  })
                }
              />
              <NumberInput
                label="Seconds"
                min={0}
                max={59}
                allowNegative={false}
                allowDecimal={false}
                value={seconds}
                onChange={(value) =>
                  setDraft({
                    minutes,
                    seconds: Math.min(59, Math.max(0, Number(value) || 0)),
                  })
                }
              />
            </Group>

            <Group>
              <Button
                onClick={toggleRunning}
                disabled={!running && remainingMs <= 0}
              >
                {running ? "Pause" : status === "paused" ? "Resume" : "Start"}
              </Button>
              <Button variant="default" onClick={() => void applyDuration()}>
                Set
              </Button>
              {status !== "idle" && (
                <Button
                  variant="subtle"
                  onClick={() =>
                    void update((current) => ({
                      timer: resetTimer(current.timer),
                    }))
                  }
                >
                  Reset
                </Button>
              )}
            </Group>
          </>
        )}
      </Stack>
    </Card>
  );
}
