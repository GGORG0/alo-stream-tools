import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_OVERLAY_STATE,
  OVERLAY_EVENT_SOURCE,
  parseOverlayState,
  parseOverlayEvent,
  readOverlayState,
  type OBSCall,
} from "../src/lib/overlay.ts";
import {
  DEFAULT_ROTATION,
  parseRotation,
  nextRotationIndex,
  insertRotationEntry,
} from "../src/lib/ticker.ts";

const source = OVERLAY_EVENT_SOURCE;

test("older stored states retain defaults for missing fields", () => {
  assert.deepEqual(parseOverlayState({ emblem: false }), {
    ...DEFAULT_OVERLAY_STATE,
    emblem: false,
  });
  for (const value of [null, [], 1, "state"])
    assert.equal(parseOverlayState(value), null);
  assert.deepEqual(
    parseOverlayState({ mode: "invalid", clockOnly: "yes" }),
    DEFAULT_OVERLAY_STATE,
  );
});

test("custom events accept OBS's emitted and declared payload shapes", () => {
  const event = { type: "restart-ticker" };
  assert.deepEqual(parseOverlayEvent({ source, ...event }), event);
  assert.deepEqual(
    parseOverlayEvent({ eventData: { source, ...event } }),
    event,
  );
  assert.equal(parseOverlayEvent({ source: "other", ...event }), null);
  assert.equal(parseOverlayEvent({ source, type: "unknown" }), null);
  assert.equal(
    parseOverlayEvent({ source, type: "state-changed", state: [] }),
    null,
  );
});

test("malformed presence and playback events are rejected without throwing", () => {
  for (const overlay of [null, [], false, 1, "id", {}, { id: "" }]) {
    assert.equal(
      parseOverlayEvent({ source, type: "overlay-hello", overlay }),
      null,
    );
  }
  assert.deepEqual(
    parseOverlayEvent({
      source,
      type: "overlay-hello",
      overlay: { id: "abc", inOBS: true },
    }),
    {
      type: "overlay-hello",
      overlay: { id: "abc", inOBS: true },
    },
  );
  assert.equal(
    parseOverlayEvent({
      source,
      type: "ticker-playing",
      overlayId: 1,
      entryId: "entry",
    }),
    null,
  );
});

test("rotation parsing normalizes headlines and guarantees unique stable ids", () => {
  assert.equal(parseRotation(null), DEFAULT_ROTATION);
  assert.deepEqual(parseRotation([]), []);
  const raw = [
    null,
    { text: " " },
    { id: "a", text: " One ", tag: " News " },
    { id: "a", text: "Two" },
    { text: "Three" },
    { id: "entry-4", text: "Four" },
  ];
  const rotation = parseRotation(raw);
  assert.equal(rotation.length, 4);
  assert.deepEqual(rotation[0], { id: "a", text: "One", tag: "News" });
  assert.equal(
    new Set(rotation.map((entry) => entry.id)).size,
    rotation.length,
  );
  assert.deepEqual(parseRotation(raw), rotation);
});

test("rotation advances after edits and inserts relative to ids", () => {
  const rotation = [
    { id: "a", text: "One" },
    { id: "b", text: "Two" },
  ];
  assert.equal(nextRotationIndex([], null), -1);
  assert.equal(nextRotationIndex(rotation, null), 0);
  assert.equal(nextRotationIndex(rotation, "a"), 1);
  assert.equal(nextRotationIndex(rotation, "b"), 0);
  assert.equal(nextRotationIndex(rotation, "removed"), 0);
  const entry = { id: "new", text: "New" };
  assert.deepEqual(
    insertRotationEntry(rotation, "b", entry).map((item) => item.id),
    ["a", "new", "b"],
  );
  assert.deepEqual(
    insertRotationEntry(rotation, "removed", entry).map((item) => item.id),
    ["a", "b", "new"],
  );
  assert.deepEqual(insertRotationEntry([], null, entry), [entry]);
});

test("read failures propagate rather than masquerading as an empty store", async () => {
  const call = (async () => {
    throw new Error("OBS unavailable");
  }) as OBSCall;
  await assert.rejects(readOverlayState(call), /OBS unavailable/);
});

test("an idle ticker explicitly clears its playhead", () => {
  assert.deepEqual(
    parseOverlayEvent({
      source,
      type: "ticker-playing",
      overlayId: "overlay",
      entryId: null,
    }),
    {
      type: "ticker-playing",
      overlayId: "overlay",
      entryId: null,
    },
  );
  assert.equal(
    parseOverlayEvent({ source, type: "ticker-playing", overlayId: "overlay" }),
    null,
  );
  assert.equal(
    parseOverlayEvent({
      source,
      type: "ticker-playing",
      overlayId: "overlay",
      entryId: "",
    }),
    null,
  );
});
