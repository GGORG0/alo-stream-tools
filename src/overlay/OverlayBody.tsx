import type { OverlayState } from "../lib/overlay";
import Emblem from "./Emblem/Emblem";
import Ticker from "./Ticker/Ticker";
import { useTickerPlayback } from "./lib/useTickerPlayback";

export default function OverlayBody({ state }: { state: OverlayState }) {
  const reportPlaying = useTickerPlayback();

  return (
    <>
      <Emblem show={state.emblem} />
      <Ticker
        clockOnly={state.clockOnly}
        mode={state.mode}
        timer={state.timer}
        rotation={state.rotation}
        onPlaying={reportPlaying}
      />
    </>
  );
}
