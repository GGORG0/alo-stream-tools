import DevConnectDialog from "./DevConnectDialog/DevConnectDialog";
import { useOverlayPassword } from "./events/useOverlayPassword";
import { isRunningInOBS } from "./lib/obsStudio";
import { useOverlayPresence } from "./lib/useOverlayPresence";
import { useOverlayState } from "../lib/useOverlayState";
import OverlayBody from "./OverlayBody";

export default function Overlay() {
  const { state } = useOverlayState();
  useOverlayPassword();
  useOverlayPresence();

  return (
    <>
      <OverlayBody state={state} />
      {!isRunningInOBS() && <DevConnectDialog />}
    </>
  );
}
