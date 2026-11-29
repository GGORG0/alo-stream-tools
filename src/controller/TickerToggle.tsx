import { Button, Card, Stack, Text } from "@mantine/core";
import { useCallback, useEffect, useState } from "react";
import { useOBS } from "../lib/obs/context";
import {
  broadcastOverlayCommand,
  parseOverlayCommand,
} from "../lib/obs/overlay";
import { useOBSEvent } from "../lib/obs/useOBSWebSocket";

export default function TickerToggle() {
  const { obs, call } = useOBS();
  const [clockOnly, setClockOnly] = useState(false);

  const send = useCallback(
    (value: boolean) => {
      void broadcastOverlayCommand(call, {
        type: "set-clock-only",
        clockOnly: value,
      }).catch((err: unknown) => {
        console.warn("Could not update the overlay ticker", err);
      });
    },
    [call],
  );

  useEffect(() => {
    send(clockOnly);
  }, [send, clockOnly]);

  useOBSEvent(obs, "CustomEvent", (payload) => {
    if (parseOverlayCommand(payload)?.type === "request-state") {
      send(clockOnly);
    }
  });

  return (
    <Card withBorder padding="lg">
      <Stack gap="sm">
        <Text fw={600}>Ticker</Text>
        <Text size="sm" c="dimmed">
          {clockOnly
            ? "Only the clock is shown in the overlay."
            : "The full ticker is shown in the overlay."}
        </Text>
        <Button
          variant="default"
          onClick={() => setClockOnly((value) => !value)}
        >
          {clockOnly ? "Show ticker" : "Hide ticker"}
        </Button>
      </Stack>
    </Card>
  );
}
