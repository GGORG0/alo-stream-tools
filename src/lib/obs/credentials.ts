import { isRecord } from "../validation.ts";
import type { OBSCredentials } from "./OBSConnection.ts";

export const DEFAULT_OBS_URL = "ws://127.0.0.1:4455";

export function isWebSocketUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return (
      (url.protocol === "ws:" || url.protocol === "wss:") &&
      url.hostname !== "" &&
      url.username === "" &&
      url.password === "" &&
      url.hash === ""
    );
  } catch {
    return false;
  }
}

export function parseStoredCredentials(
  raw: string | undefined,
): OBSCredentials | null {
  try {
    const value: unknown = JSON.parse(raw ?? "null");
    if (
      !isRecord(value) ||
      typeof value.url !== "string" ||
      typeof value.password !== "string" ||
      !isWebSocketUrl(value.url)
    )
      return null;
    return { url: value.url.trim(), password: value.password };
  } catch {
    return null;
  }
}
