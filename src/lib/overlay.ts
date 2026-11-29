import type { OBSRequestTypes, OBSResponseTypes } from "./obs/useOBSWebSocket";
import {
  DEFAULT_TIMER,
  parseTimerState,
  type ClockMode,
  type TimerState,
} from "./obs/timer";
import {
  DEFAULT_ROTATION,
  parseRotation,
  type TickerEntry,
} from "./obs/ticker";

/**
 * How the controller and the overlay talk to each other.
 *
 * Two channels on purpose:
 * - the password travels as an `obs-browser` vendor event, because the overlay
 *   needs it before it can reach OBS at all;
 * - everything else is an obs-websocket custom event, so any number of
 *   controllers and overlays (also ones running in a dev browser) stay in sync.
 *
 * The state itself lives in OBS's persistent data, which is the source of
 * truth: everyone seeds from it on connect, and a writer notifies the others
 * after it has stored a change.
 */

/** Vendor obs-browser registers with obs-websocket. */
const OBS_BROWSER_VENDOR = "obs-browser";

/** Vendor event that carries the OBS websocket password. */
export const OVERLAY_PASSWORD_EVENT = "overlay-set-password";

/** Marks our custom events, so broadcasts from other tools are ignored. */
export const OVERLAY_EVENT_SOURCE = "alo-stream-tools";

/** Where OBS keeps the shared overlay state. */
const STATE_REALM = "OBS_WEBSOCKET_DATA_REALM_GLOBAL";
const STATE_SLOT = "alo-stream-tools.overlay-state";

export type OverlayState = {
  /** The ticker shows only the clock. */
  clockOnly: boolean;
  /** The emblem is visible. */
  emblem: boolean;
  /** Whether the overlay clock tells the time or counts down. */
  mode: ClockMode;
  /** The shared countdown, running on wall-clock time. */
  timer: TimerState;
  /** Headlines the ticker scrolls through, in order. */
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
  /** Random id, fresh on every page load. */
  id: string;
  /** Running inside an OBS browser source rather than a dev browser. */
  inOBS: boolean;
};

export type OverlayEvent =
  | { type: "state-changed"; state: OverlayState }
  | { type: "overlay-hello"; overlay: OverlayDescriptor }
  | { type: "request-presence" }
  /** Which headline an overlay is scrolling right now (ephemeral). */
  | { type: "ticker-playing"; overlayId: string; entryId: string }
  /** Start the rotation over from the first headline. */
  | { type: "restart-ticker" };

type OBSCall = <K extends keyof OBSRequestTypes>(
  requestType: K,
  requestData?: OBSRequestTypes[K],
) => Promise<OBSResponseTypes[K]>;

/** Ask OBS to dispatch the password event in every browser source. */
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

/** Send an event to every obs-websocket client. */
export function broadcastOverlayEvent(
  call: OBSCall,
  event: OverlayEvent,
): Promise<unknown> {
  return call("BroadcastCustomEvent", {
    eventData: { source: OVERLAY_EVENT_SOURCE, ...event },
  });
}

/* -------------------------------------------------------------------------- */
/* State store                                                                */
/* -------------------------------------------------------------------------- */

/** Read the state OBS keeps; null when nothing is stored yet. */
export async function readOverlayState(
  call: OBSCall,
): Promise<OverlayState | null> {
  try {
    const { slotValue } = await call("GetPersistentData", {
      realm: STATE_REALM,
      slotName: STATE_SLOT,
    });
    return parseOverlayState(slotValue);
  } catch {
    // No value stored yet, or an OBS build without persistent data.
    return null;
  }
}

/** Store the state in OBS, where every client reads it back from. */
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

/* -------------------------------------------------------------------------- */
/* Payload parsing                                                            */
/* -------------------------------------------------------------------------- */

/**
 * obs-websocket-js hands a `CustomEvent` listener the broadcast payload itself
 * (`this.emit(eventType, d.eventData)`), even though its own type claims the
 * argument is `{ eventData }`. Accept either shape.
 */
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

function pickBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

/** Tolerates missing keys, so new fields can be added without breaking old data. */
export function parseOverlayState(value: unknown): OverlayState | null {
  if (typeof value !== "object" || value === null) return null;
  const data = value as Record<string, unknown>;
  return {
    clockOnly: pickBoolean(data.clockOnly, DEFAULT_OVERLAY_STATE.clockOnly),
    emblem: pickBoolean(data.emblem, DEFAULT_OVERLAY_STATE.emblem),
    mode: data.mode === "timer" ? "timer" : "clock",
    timer: parseTimerState(data.timer),
    rotation: parseRotation(data.rotation),
  };
}

/** Validate a `CustomEvent` payload; null when it is not one of ours. */
export function parseOverlayEvent(payload: unknown): OverlayEvent | null {
  const unwrapped = unwrapPayload(payload);
  if (typeof unwrapped !== "object" || unwrapped === null) return null;

  const event = unwrapped as Record<string, unknown>;
  if (event.source !== OVERLAY_EVENT_SOURCE) return null;

  switch (event.type) {
    case "state-changed": {
      const state = parseOverlayState(event.state);
      return state === null ? null : { type: "state-changed", state };
    }
    case "overlay-hello": {
      const overlay = event.overlay as Record<string, unknown> | undefined;
      if (typeof overlay?.id !== "string") return null;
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
      if (typeof overlayId !== "string" || typeof entryId !== "string") {
        return null;
      }
      return { type: "ticker-playing", overlayId, entryId };
    }
    default:
      return null;
  }
}
