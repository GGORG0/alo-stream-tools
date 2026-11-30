import { useEffect, useEffectEvent } from "react";
import { useOBS } from "./obs/context.ts";
import { parseOverlayEvent, type OverlayEvent } from "./overlay.ts";

export function useOverlayEvent(handler: (event: OverlayEvent) => void): void {
  const { obs } = useOBS();
  const onEvent = useEffectEvent(handler);

  useEffect(() => {
    const listener = (payload: unknown) => {
      const event = parseOverlayEvent(payload);
      if (event) onEvent(event);
    };
    obs.on("CustomEvent", listener);
    return () => {
      obs.off("CustomEvent", listener);
    };
  }, [obs]);
}
