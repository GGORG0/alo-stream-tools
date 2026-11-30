import { Badge } from "@mantine/core";
import type { OBSConnectionStatus } from "../lib/obs/useOBSWebSocket.ts";

const STATUS_LABEL: Record<OBSConnectionStatus, string> = {
  disconnected: "Disconnected",
  connecting: "Connecting",
  reconnecting: "Reconnecting",
  connected: "Connected",
};

const STATUS_COLOR: Record<OBSConnectionStatus, string> = {
  disconnected: "gray",
  connecting: "yellow",
  reconnecting: "yellow",
  connected: "green",
};

export default function ConnectionBadge({
  status,
  error,
}: {
  status: OBSConnectionStatus;
  error: Error | null;
}) {
  const failed = status === "disconnected" && error !== null;

  return (
    <Badge
      variant="dot"
      size="lg"
      color={failed ? "red" : STATUS_COLOR[status]}
      aria-live="polite"
    >
      {failed ? "Connection failed" : STATUS_LABEL[status]}
    </Badge>
  );
}
