import type { OBSRequestTypes } from "./useOBSWebSocket";

const OBS_BROWSER_VENDOR = "obs-browser";
export const OVERLAY_PASSWORD_EVENT = "overlay-set-password";
export const OVERLAY_COMMAND_SOURCE = "alo-stream-tools";

export type OverlayCommand =
  | { type: "set-clock-only"; clockOnly: boolean }
  | { type: "request-state" };

type OBSCall = <K extends keyof OBSRequestTypes>(
  requestType: K,
  requestData?: OBSRequestTypes[K],
) => Promise<unknown>;

export function emitOverlayPassword(
  call: OBSCall,
  password: string,
): Promise<unknown> {
  return call("CallVendorRequest", {
    vendorName: OBS_BROWSER_VENDOR,
    requestType: "emit_event",
    requestData: {
      event_name: OVERLAY_PASSWORD_EVENT,
      event_data: { password },
    },
  });
}

export function broadcastOverlayCommand(
  call: OBSCall,
  command: OverlayCommand,
): Promise<unknown> {
  return call("BroadcastCustomEvent", {
    eventData: { source: OVERLAY_COMMAND_SOURCE, ...command },
  });
}

function unwrapPayload(payload: unknown): unknown {
  if (
    typeof payload === "object" &&
    payload !== null &&
    !("source" in payload) &&
    "eventData" in payload
  ) {
    return (payload as { eventData: unknown }).eventData;
  }
  return payload;
}

export function parseOverlayCommand(payload: unknown): OverlayCommand | null {
  const eventData = unwrapPayload(payload);
  if (typeof eventData !== "object" || eventData === null) return null;
  const data = eventData as Record<string, unknown>;
  if (data.source !== OVERLAY_COMMAND_SOURCE) return null;
  if (data.type === "request-state") return { type: "request-state" };
  if (data.type === "set-clock-only" && typeof data.clockOnly === "boolean") {
    return { type: "set-clock-only", clockOnly: data.clockOnly };
  }
  return null;
}
