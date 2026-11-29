import DevConnectDialog from "./DevConnectDialog/DevConnectDialog";
import Emblem from "./Emblem/Emblem";
import Ticker from "./Ticker/Ticker";
import { isRunningInOBS } from "./obsStudio";
import { useOverlayPassword } from "./useOverlayPassword";
import { useTickerCommand } from "./useTickerCommand";

export default function Overlay() {
  const clockOnly = useTickerCommand();
  useOverlayPassword();

  return (
    <>
      <Emblem />
      <Ticker clockOnly={clockOnly} />
      {!isRunningInOBS() && <DevConnectDialog />}
    </>
  );
}
