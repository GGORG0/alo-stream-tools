import type { OverlayState } from "../lib/overlay";
import Emblem from "./Emblem/Emblem";
import Ticker from "./Ticker/Ticker";

export default function OverlayBody({ state }: { state: OverlayState }) {
  return (
    <>
      <Emblem show={state.emblem} />
      <Ticker
        clockOnly={state.clockOnly}
        mode={state.mode}
        timer={state.timer}
      />
    </>
  );
}
