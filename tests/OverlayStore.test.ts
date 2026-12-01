import assert from "node:assert/strict";
import { test } from "node:test";
import { OverlayStore } from "../src/lib/state/OverlayStore.ts";
import {
  DEFAULT_OVERLAY_STATE,
  type OverlayState,
} from "../src/lib/overlay.ts";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function fixture() {
  let persisted: OverlayState | null = null;
  const broadcasts: OverlayState[] = [];
  const persistence = {
    read: async () => persisted,
    write: async (state: OverlayState) => {
      persisted = state;
    },
    broadcast: async (state: OverlayState) => {
      broadcasts.push(state);
    },
  };
  return { persistence, broadcasts, store: new OverlayStore(persistence) };
}

test("rapid edits across controller sections are serialized and combined", async () => {
  const { store, broadcasts } = fixture();
  await store.connect();
  await Promise.all([
    store.update({ emblem: false }),
    store.update({ clockOnly: true }),
    store.update((current) => ({
      rotation: [...current.rotation, { id: "new", text: "New" }],
    })),
  ]);
  const { state, saving, error } = store.getSnapshot();
  assert.equal(state.emblem, false);
  assert.equal(state.clockOnly, true);
  assert.equal(state.rotation.at(-1)?.id, "new");
  assert.equal(broadcasts.length, 3);
  assert.equal(saving, false);
  assert.equal(error, null);
});

test("a failed write does not update the display or broadcast unsaved state", async () => {
  const { store, persistence, broadcasts } = fixture();
  await store.connect();
  persistence.write = async () => {
    throw new Error("write failed");
  };
  await store.update({ emblem: false });
  assert.equal(store.getSnapshot().state.emblem, true);
  assert.match(store.getSnapshot().error!.message, /write failed/);
  assert.equal(broadcasts.length, 0);
});

test("failed reads do not allow writes based on stale local state", async () => {
  const { store, persistence, broadcasts } = fixture();
  await store.connect();
  persistence.read = async () => {
    throw new Error("read failed");
  };
  await store.update({ emblem: false });
  assert.equal(store.getSnapshot().state.emblem, true);
  assert.equal(broadcasts.length, 0);
  assert.match(store.getSnapshot().error!.message, /read failed/);
});

test("broadcast failures preserve the successfully persisted state and the queue recovers", async () => {
  const { store, persistence } = fixture();
  await store.connect();
  persistence.broadcast = async () => {
    throw new Error("broadcast failed");
  };
  await store.update({ emblem: false });
  assert.equal(store.getSnapshot().state.emblem, false);
  assert.match(store.getSnapshot().error!.message, /broadcast failed/);
  persistence.broadcast = async () => {};
  await store.update({ clockOnly: true });
  assert.equal(store.getSnapshot().state.emblem, false);
  assert.equal(store.getSnapshot().state.clockOnly, true);
  assert.equal(store.getSnapshot().error, null);
});

test("a state event takes precedence over an older initial read", async () => {
  const { store, persistence } = fixture();
  const pending = deferred<OverlayState | null>();
  persistence.read = () => pending.promise;
  const connected = store.connect();
  store.receive({ ...DEFAULT_OVERLAY_STATE, emblem: false });
  pending.resolve(DEFAULT_OVERLAY_STATE);
  await connected;
  assert.equal(store.getSnapshot().state.emblem, false);
  assert.equal(store.getSnapshot().loading, false);
});

test("reads from a previous connection cannot overwrite reconnect state", async () => {
  const { store, persistence } = fixture();
  const pending = deferred<OverlayState | null>();
  persistence.read = () => pending.promise;
  const previous = store.connect();
  store.disconnect();
  persistence.read = async () => ({
    ...DEFAULT_OVERLAY_STATE,
    clockOnly: true,
  });
  await store.connect();
  pending.resolve(DEFAULT_OVERLAY_STATE);
  await previous;
  assert.equal(store.getSnapshot().state.clockOnly, true);
});

test("disconnect cancels in-flight and queued edits", async () => {
  const { store, persistence, broadcasts } = fixture();
  await store.connect();
  const pending = deferred<OverlayState | null>();
  persistence.read = () => pending.promise;
  const first = store.update({ emblem: false });
  const second = store.update({ clockOnly: true });
  await Promise.resolve();
  store.disconnect();
  pending.resolve(DEFAULT_OVERLAY_STATE);
  await Promise.all([first, second]);
  assert.equal(broadcasts.length, 0);
  assert.deepEqual(store.getSnapshot().state, DEFAULT_OVERLAY_STATE);
});

test("load errors clear the loading indicator and can be retried", async () => {
  const { store, persistence } = fixture();
  persistence.read = async () => {
    throw new Error("offline");
  };
  await store.connect();
  assert.equal(store.getSnapshot().loading, false);
  assert.match(store.getSnapshot().error!.message, /offline/);
  persistence.read = async () => null;
  await store.connect();
  assert.equal(store.getSnapshot().error, null);
});

test("update reports persistence success separately from broadcast delivery", async () => {
  const { store, persistence } = fixture();
  assert.equal(await store.update({ emblem: false }), false);
  await store.connect();
  assert.equal(await store.update({ emblem: false }), true);
  persistence.broadcast = async () => {
    throw new Error("broadcast failed");
  };
  assert.equal(await store.update({ clockOnly: true }), true);
  persistence.write = async () => {
    throw new Error("write failed");
  };
  assert.equal(await store.update({ emblem: true }), false);
});
