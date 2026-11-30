import DevConnectDialog from "./DevConnectDialog/DevConnectDialog.tsx";
import { useOverlayPassword } from "./events/useOverlayPassword.ts";
import { isRunningInOBS } from "./lib/obsStudio.ts";
import { useOverlayPresence } from "./lib/useOverlayPresence.ts";
import { useOverlayState } from "../lib/useOverlayState.ts";
import Emblem from "./Emblem/Emblem.tsx";
import Strip from "./Strip/Strip.tsx";
import { useTickerPlayback } from "./lib/useTickerPlayback.ts";

export default function OverlayApp() {
  const { state } = useOverlayState();
  const reportPlaying = useTickerPlayback();
  useOverlayPassword();
  useOverlayPresence();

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
      {!isRunningInOBS() && <DevConnectDialog />}
    </>
  );
}
