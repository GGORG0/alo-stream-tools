import { useEffect, useRef } from "react";
import { useOverlayEvent } from "../../lib/useOverlayEvent.ts";
import type { TickerEntry } from "../../lib/ticker.ts";
import { TickerEngine } from "./TickerEngine.ts";
import { createTickerItem } from "./createTickerItem.ts";
import css from "./Ticker.module.css";

interface TickerProps {
  active: boolean;
  rotation: readonly TickerEntry[];
  onPlaying: (entryId: string | null) => void;
}

export default function Ticker({ active, rotation, onPlaying }: TickerProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<TickerEngine | null>(null);
  const rotationRef = useRef(rotation);

  useEffect(() => {
    rotationRef.current = rotation;
    engineRef.current?.setRotation(rotation);
  }, [rotation]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    // Measure headlines only after the font has loaded.
    void document.fonts.ready.then(() => {
      if (cancelled || !hostRef.current) return;
      const engine = new TickerEngine(
        hostRef.current,
        createTickerItem,
        onPlaying,
      );
      engineRef.current = engine;
      engine.setRotation(rotationRef.current);
    });
    return () => {
      cancelled = true;
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [active, onPlaying]);

  useOverlayEvent((event) => {
    if (event.type === "restart-ticker") engineRef.current?.restart();
  });

  return <div className={css.host} ref={hostRef} />;
}
