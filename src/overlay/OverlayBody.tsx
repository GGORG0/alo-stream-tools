import type { OverlayState } from "../lib/overlay";
import Emblem from "./Emblem/Emblem";
import Strip from "./Strip/Strip";
import { useTickerPlayback } from "./lib/useTickerPlayback";

export default function OverlayBody({ state }: { state: OverlayState }) {
  const reportPlaying = useTickerPlayback();

  return (
    <>
      <Emblem show={state.emblem} />
      <Strip
        clockOnly={state.clockOnly}
        mode={state.mode}
        timer={state.timer}
        rotation={state.rotation}
        onPlaying={reportPlaying}
      />
    </>
  );
}
