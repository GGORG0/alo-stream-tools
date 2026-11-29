import { useEffect } from "react";
import { useOBS } from "../lib/obs/context";
import { emitOverlayPassword } from "../lib/obs/overlay";

const REPUSH_INTERVAL_MS = 10_000;

export default function OverlayBridge() {
  const { isConnected, credentials, call } = useOBS();
  const password = credentials?.password ?? null;

  useEffect(() => {
    if (!isConnected || password === null) return;

    const push = () => {
      void emitOverlayPassword(call, password).catch((err: unknown) => {
        console.warn("Could not send the password to the overlay", err);
      });
    };

    push();
    const timer = setInterval(push, REPUSH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isConnected, password, call]);

  return null;
}
