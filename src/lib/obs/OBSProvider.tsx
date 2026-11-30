import type { PropsWithChildren } from "react";
import {
  useOBSWebSocket,
  type UseOBSWebSocketOptions,
} from "./useOBSWebSocket.ts";
import { OBSContext } from "./context.ts";
import { useDevLoginApi } from "./devLogin.ts";

export default function OBSProvider({
  children,
  ...options
}: PropsWithChildren<UseOBSWebSocketOptions>) {
  const connection = useOBSWebSocket(options);
  useDevLoginApi(connection);
  return <OBSContext value={connection}>{children}</OBSContext>;
}
