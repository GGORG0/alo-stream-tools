import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { TickerEngine } from "../src/overlay/Ticker/TickerEngine.ts";
import type { TickerEntry } from "../src/lib/ticker.ts";

class TestItem {
  removed = false;
  animation = {
    currentTime: 0,
    onfinish: null as (() => void) | null,
    effect: {
      setKeyframes: (frames: Keyframe[]) => {
        this.keyframes = frames;
      },
      updateTiming: (options: OptionalEffectTiming) => {
        this.duration = Number(options.duration);
      },
    },
    cancelled: false,
    cancel() {
      this.cancelled = true;
    },
  };
  keyframes: Keyframe[] = [];
  duration = 0;
  offsetWidth = 1_100;

  animate(keyframes: Keyframe[], options: KeyframeAnimationOptions) {
    this.keyframes = keyframes;
    this.duration = Number(options.duration);
    return this.animation;
  }

  remove() {
    this.removed = true;
  }
  finish() {
    this.animation.onfinish?.();
  }
}

function fixture(context: TestContext) {
  const frames = new Map<number, FrameRequestCallback>();
  let frameId = 0;
  const originalRequest = globalThis.requestAnimationFrame;
  const originalCancel = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = (callback) => {
    frames.set(++frameId, callback);
    return frameId;
  };
  globalThis.cancelAnimationFrame = (id) => {
    frames.delete(id);
  };
  const items: TestItem[] = [];
  const playing: (string | null)[] = [];
  const viewportSize = { clientWidth: 1_000, append() {} };
  const viewport = viewportSize as unknown as HTMLElement;
  const engine = new TickerEngine(
    viewport,
    () => {
      const item = new TestItem();
      items.push(item);
      return item as unknown as HTMLElement;
    },
    (id) => playing.push(id),
  );
  context.after(() => {
    engine.destroy();
    globalThis.requestAnimationFrame = originalRequest;
    globalThis.cancelAnimationFrame = originalCancel;
  });
  const advance = (ms: number) => {
    for (const item of items) item.animation.currentTime += ms;
    const callbacks = [...frames.values()];
    frames.clear();
    for (const callback of callbacks) callback(0);
  };
  return { engine, items, playing, frames, advance, viewportSize };
}

const rotation: TickerEntry[] = [
  { id: "a", text: "One" },
  { id: "b", text: "Two" },
];

test("ticker preserves scrolling speed and starts the next headline at the tail", (context) => {
  const { engine, items, playing, advance } = fixture(context);
  engine.setRotation(rotation);
  assert.deepEqual(items[0].keyframes, [
    { transform: "translateX(0)" },
    { transform: "translateX(-2100px)" },
  ]);
  assert.equal(items[0].duration, (2_100 / 110) * 1_000);
  advance(9_999);
  assert.deepEqual(playing, ["a"]);
  advance(1);
  assert.deepEqual(playing, ["a", "b"]);
  assert.equal(items[0].removed, false);
});

test("editing the rotation preserves existing items and follows their stable ids", (context) => {
  const { engine, items, playing, advance } = fixture(context);
  engine.setRotation(rotation);
  engine.setRotation([{ id: "new", text: "New" }, ...rotation]);
  assert.equal(items.length, 1);
  assert.equal(items[0].removed, false);
  advance(10_000);
  assert.deepEqual(playing, ["a", "b"]);
});

test("emptying and refilling the rotation resumes without a stalled ticker", (context) => {
  const { engine, items, playing, advance } = fixture(context);
  engine.setRotation(rotation);
  engine.setRotation([]);
  advance(10_000);
  items[0].finish();
  assert.deepEqual(playing, ["a", null]);
  engine.setRotation([rotation[1]]);
  assert.deepEqual(playing, ["a", null, "b"]);
  assert.equal(items.length, 2);
});

test("restart cancels existing items and leaves a single animation loop", (context) => {
  const { engine, items, playing, frames, advance } = fixture(context);
  engine.setRotation(rotation);
  advance(10_000);
  engine.restart();
  assert.deepEqual(playing, ["a", "b", "a"]);
  assert.equal(items[0].animation.cancelled, true);
  assert.equal(items[1].animation.cancelled, true);
  assert.equal(items[0].removed, true);
  assert.equal(frames.size, 1);
  engine.destroy();
  assert.equal(frames.size, 0);
  assert.equal(playing.at(-1), null);
});

test("clock width changes adjust live animations without restarting headlines", (context) => {
  const { engine, items, playing, advance, viewportSize } = fixture(context);
  engine.setRotation(rotation);
  advance(2_000);
  viewportSize.clientWidth = 800;
  advance(0);
  assert.deepEqual(playing, ["a"]);
  assert.equal(items[0].animation.currentTime, 2_000);
  assert.equal(items[0].keyframes[1].transform, "translateX(-1900px)");
  assert.equal(items[0].duration, (1_900 / 110) * 1_000);
});
