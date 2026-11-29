/** One headline in the ticker rotation. */
export type TickerEntry = {
  /** Stable id, so the overlay can keep its place when the list is edited. */
  id: string;
  /** Optional small label shown before the headline. */
  tag?: string;
  text: string;
};

/** Shown until the controller has its own rotation stored. */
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

/** Tolerant parse of whatever another client (or an older version) stored. */
export function parseRotation(value: unknown): TickerEntry[] {
  if (!Array.isArray(value)) return DEFAULT_ROTATION;

  const entries: TickerEntry[] = [];
  value.forEach((raw, index) => {
    if (typeof raw !== "object" || raw === null) return;
    const data = raw as Record<string, unknown>;
    if (typeof data.text !== "string") return;

    const text = data.text.trim();
    if (text === "") return;

    const tag = typeof data.tag === "string" ? data.tag.trim() : "";
    entries.push({
      id:
        typeof data.id === "string" && data.id !== ""
          ? data.id
          : `entry-${index}`,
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

/**
 * Index of the entry that follows `lastId`, wrapping around. Unknown ids (the
 * entry was removed meanwhile) start the rotation from the top again.
 */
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
  index: number,
  entry: TickerEntry,
): TickerEntry[] {
  const at = Math.min(Math.max(index, 0), rotation.length);
  return [...rotation.slice(0, at), entry, ...rotation.slice(at)];
}
