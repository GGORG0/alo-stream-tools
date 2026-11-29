import { useCallback, useEffect, useRef, useState } from "react";
import { useOBS } from "./obs/context";
import { useOBSEvent } from "./obs/useOBSEvent";
import {
  broadcastOverlayEvent,
  DEFAULT_OVERLAY_STATE,
  parseOverlayEvent,
  readOverlayState,
  writeOverlayState,
  type OverlayState,
} from "./overlay";

/** Either the fields to change, or a function of the current (fresh) state. */
export type OverlayStatePatch =
  | Partial<OverlayState>
  | ((current: OverlayState) => Partial<OverlayState>);

export interface UseOverlayStateResult {
  state: OverlayState;
  update: (patch: OverlayStatePatch) => Promise<void>;
}

export function useOverlayState(): UseOverlayStateResult {
  const { obs, call, isConnected } = useOBS();
  const [state, setState] = useState<OverlayState>(DEFAULT_OVERLAY_STATE);
  // Only the newest read may land; otherwise an older response could win the
  // race against a newer state and leave this client out of sync.
  const readSeqRef = useRef(0);

  const reload = useCallback(async () => {
    if (!isConnected) return;
    const seq = ++readSeqRef.current;
    const stored = await readOverlayState(call);
    if (seq !== readSeqRef.current || stored === null) return;
    setState(stored);
  }, [call, isConnected]);

  // Seed from the store, and catch up after every reconnect.
  useEffect(() => {
    if (!isConnected) return;
    // Reading is asynchronous, so this is not the synchronous setState the
    // rule is about; the hook has to sync with the OBS websocket either way.
    // eslint-disable-next-line react/set-state-in-effect
    void reload();
  }, [isConnected, reload]);

  // Someone else changed the state: apply their version, then trust the store.
  useOBSEvent(obs, "CustomEvent", (payload) => {
    const event = parseOverlayEvent(payload);
    if (event?.type !== "state-changed") return;
    setState(event.state);
    void reload();
  });

  const update = useCallback(
    async (patch: OverlayStatePatch) => {
      // Read-modify-write: two controllers editing at the same time must not
      // clobber each other. A function patch sees the freshly read state.
      const stored = await readOverlayState(call);
      const base = stored ?? state;
      const next = {
        ...base,
        ...(typeof patch === "function" ? patch(base) : patch),
      };
      setState(next);

      try {
        await writeOverlayState(call, next);
      } catch (err) {
        console.warn("[obs] could not store the overlay state", err);
      }

      await broadcastOverlayEvent(call, {
        type: "state-changed",
        state: next,
      }).catch((err: unknown) => {
        console.warn("[obs] could not broadcast the overlay state", err);
      });
    },
    [call, state],
  );

  return { state, update };
}
