import { useEffect, useState, type PropsWithChildren } from "react";
import { useOBS } from "../obs/context.ts";
import { useOverlayEvent } from "../useOverlayEvent.ts";
import {
  broadcastOverlayEvent,
  readOverlayState,
  writeOverlayState,
} from "../overlay.ts";
import { OverlayStore } from "./OverlayStore.ts";
import { OverlayStateContext } from "./context.ts";

export default function OverlayStateProvider({ children }: PropsWithChildren) {
  const { call, isConnected } = useOBS();
  const [store] = useState(
    () =>
      new OverlayStore({
        read: () => readOverlayState(call),
        write: (state) => writeOverlayState(call, state),
        broadcast: (state) =>
          broadcastOverlayEvent(call, { type: "state-changed", state }),
      }),
  );

  useOverlayEvent((event) => {
    if (event.type === "state-changed") store.receive(event.state);
  });

  useEffect(() => {
    if (!isConnected) return;
    void store.connect();
    return () => store.disconnect();
  }, [store, isConnected]);

  return <OverlayStateContext value={store}>{children}</OverlayStateContext>;
}
