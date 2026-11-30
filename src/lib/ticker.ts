import { isRecord } from "./validation.ts";

export type TickerEntry = {
  id: string;
  tag?: string;
  text: string;
};

export const DEFAULT_ROTATION: TickerEntry[] = [
  { id: "welcome", tag: "Alo", text: "Welcome to ALO Stream Tools" },
  {
    id: "schedule",
    tag: "Today",
    text: "Scene, audio and overlay controls all live in one remote",
  },
  {
    id: "show",
    tag: "Show",
    text: "Headlines scroll on their own and can be edited at any time",
  },
];

export function parseRotation(value: unknown): TickerEntry[] {
  if (!Array.isArray(value)) return DEFAULT_ROTATION;

  const entries: TickerEntry[] = [];
  const ids = new Set<string>();
  value.forEach((raw, index) => {
    if (!isRecord(raw)) return;
    const data = raw;
    if (typeof data.text !== "string") return;

    const text = data.text.trim();
    if (text === "") return;

    const tag = typeof data.tag === "string" ? data.tag.trim() : "";
    const candidate =
      typeof data.id === "string" && data.id.trim() !== ""
        ? data.id
        : `entry-${index}`;
    let id = candidate;
    while (ids.has(id)) id += `-${index}`;
    ids.add(id);
    entries.push({
      id,
      text,
      ...(tag === "" ? {} : { tag }),
    });
  });
  return entries;
}

export function createTickerEntry(text: string, tag = ""): TickerEntry {
  const label = tag.trim();
  return {
    id: `entry-${Math.random().toString(36).slice(2, 9)}`,
    text: text.trim(),
    ...(label === "" ? {} : { tag: label }),
  };
}

export function nextRotationIndex(
  rotation: readonly TickerEntry[],
  lastId: string | null,
): number {
  const length = rotation.length;
  if (length === 0) return -1;
  const last =
    lastId === null ? -1 : rotation.findIndex((entry) => entry.id === lastId);
  return (last + 1) % length;
}

export function insertRotationEntry(
  rotation: readonly TickerEntry[],
  beforeId: string | null,
  entry: TickerEntry,
): TickerEntry[] {
  const index = rotation.findIndex((item) => item.id === beforeId);
  const at = index < 0 ? rotation.length : index;
  return [...rotation.slice(0, at), entry, ...rotation.slice(at)];
}
