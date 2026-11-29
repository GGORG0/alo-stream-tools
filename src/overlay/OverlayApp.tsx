import OBSProvider from "../lib/obs/OBSProvider";
import Overlay from "./Overlay";

export default function OverlayApp() {
  return (
    <OBSProvider maxReconnectDelay={5_000}>
      <Overlay />
    </OBSProvider>
  );
}
