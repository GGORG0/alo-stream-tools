import type { OBSRequestTypes, OBSResponseTypes } from "obs-websocket-js";
import { isRecord } from "./validation.ts";
import {
  DEFAULT_TIMER,
  parseTimerState,
  type ClockMode,
  type TimerState,
} from "./timer.ts";
import { DEFAULT_ROTATION, parseRotation, type TickerEntry } from "./ticker.ts";

const OBS_BROWSER_VENDOR = "obs-browser";

export const OVERLAY_HEARTBEAT_MS = 5_000;

export const OVERLAY_PASSWORD_EVENT = "overlay-set-password";

export const OVERLAY_EVENT_SOURCE = "alo-stream-tools";

const STATE_REALM = "OBS_WEBSOCKET_DATA_REALM_GLOBAL";
const STATE_SLOT = "alo-stream-tools.overlay-state";

export type OverlayState = {
  clockOnly: boolean;
  emblem: boolean;
  mode: ClockMode;
  timer: TimerState;
  rotation: TickerEntry[];
};

export const DEFAULT_OVERLAY_STATE: OverlayState = {
  clockOnly: false,
  emblem: true,
  mode: "clock",
  timer: DEFAULT_TIMER,
  rotation: DEFAULT_ROTATION,
};

export type OverlayDescriptor = {
  id: string;
  inOBS: boolean;
};

export type OverlayEvent =
  | { type: "state-changed"; state: OverlayState }
  | { type: "overlay-hello"; overlay: OverlayDescriptor }
  | { type: "request-presence" }
  | { type: "ticker-playing"; overlayId: string; entryId: string | null }
  | { type: "restart-ticker" };

export type OBSCall = <K extends keyof OBSRequestTypes>(
  requestType: K,
  requestData?: OBSRequestTypes[K],
) => Promise<OBSResponseTypes[K]>;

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

export function broadcastOverlayEvent(
  call: OBSCall,
  event: OverlayEvent,
): Promise<unknown> {
  return call("BroadcastCustomEvent", {
    eventData: { source: OVERLAY_EVENT_SOURCE, ...event },
  });
}

export async function readOverlayState(
  call: OBSCall,
): Promise<OverlayState | null> {
  const { slotValue } = await call("GetPersistentData", {
    realm: STATE_REALM,
    slotName: STATE_SLOT,
  });
  return parseOverlayState(slotValue);
}

export function writeOverlayState(
  call: OBSCall,
  state: OverlayState,
): Promise<unknown> {
  return call("SetPersistentData", {
    realm: STATE_REALM,
    slotName: STATE_SLOT,
    slotValue: state,
  });
}

// obs-websocket-js emits CustomEvent data directly despite its wrapped type.
function unwrapPayload(payload: unknown): unknown {
  if (isRecord(payload) && !("source" in payload) && "eventData" in payload) {
    return payload.eventData;
  }
  return payload;
}

function pickBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function parseOverlayState(value: unknown): OverlayState | null {
  if (!isRecord(value)) return null;
  const data = value;
  return {
    clockOnly: pickBoolean(data.clockOnly, DEFAULT_OVERLAY_STATE.clockOnly),
    emblem: pickBoolean(data.emblem, DEFAULT_OVERLAY_STATE.emblem),
    mode: data.mode === "timer" ? "timer" : "clock",
    timer: parseTimerState(data.timer),
    rotation: parseRotation(data.rotation),
  };
}

export function parseOverlayEvent(payload: unknown): OverlayEvent | null {
  const unwrapped = unwrapPayload(payload);
  if (!isRecord(unwrapped)) return null;

  const event = unwrapped;
  if (event.source !== OVERLAY_EVENT_SOURCE) return null;

  switch (event.type) {
    case "state-changed": {
      const state = parseOverlayState(event.state);
      return state === null ? null : { type: "state-changed", state };
    }
    case "overlay-hello": {
      const overlay = event.overlay;
      if (
        !isRecord(overlay) ||
        typeof overlay.id !== "string" ||
        overlay.id === ""
      )
        return null;
      return {
        type: "overlay-hello",
        overlay: { id: overlay.id, inOBS: overlay.inOBS === true },
      };
    }
    case "request-presence":
      return { type: "request-presence" };
    case "restart-ticker":
      return { type: "restart-ticker" };
    case "ticker-playing": {
      const { overlayId, entryId } = event;
      if (
        typeof overlayId !== "string" ||
        overlayId === "" ||
        (entryId !== null && (typeof entryId !== "string" || entryId === ""))
      ) {
        return null;
      }
      return { type: "ticker-playing", overlayId, entryId };
    }
    default:
      return null;
  }
}
