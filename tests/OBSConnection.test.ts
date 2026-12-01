import assert from "node:assert/strict";
import { test } from "node:test";
import { OBSConnection } from "../src/lib/obs/OBSConnection.ts";
import { withTimeout } from "../src/lib/withTimeout.ts";

const credentials = { url: "ws://localhost:4455", password: "" };
const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

function fixture(maxDelay?: number) {
  const attempts: string[] = [];
  const transport = {
    connect: async (url: string, _password?: string): Promise<unknown> => {
      attempts.push(url);
      return undefined;
    },
    disconnect: async () => {},
  };
  return {
    transport,
    attempts,
    connection: new OBSConnection(transport, maxDelay),
  };
}

test("connect and disconnect publish the lifecycle and notify subscribers", async () => {
  const { connection, attempts } = fixture();
  const statuses: string[] = [];
  const unsubscribe = connection.subscribe(() =>
    statuses.push(connection.getSnapshot().status),
  );
  await connection.connect(credentials);
  assert.deepEqual(attempts, [credentials.url]);
  assert.equal(connection.getSnapshot().status, "connected");
  await connection.disconnect();
  unsubscribe();
  assert.deepEqual(statuses, ["connecting", "connected", "disconnected"]);
});

test("failed connections retry with capped exponential backoff", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const { connection, transport } = fixture(5_000);
  let attempts = 0;
  transport.connect = async () => {
    attempts++;
    throw new Error("offline");
  };
  context.after(() => connection.disconnect());
  await connection.connect(credentials);
  assert.equal(connection.getSnapshot().status, "reconnecting");
  for (const delay of [2_000, 4_000, 5_000, 5_000]) {
    const before = attempts;
    context.mock.timers.tick(delay - 1);
    await flush();
    assert.equal(attempts, before);
    context.mock.timers.tick(1);
    await flush();
    assert.equal(attempts, before + 1);
  }
});

test("dropped connections reconnect and clear the previous error", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const { connection, attempts } = fixture();
  context.after(() => connection.disconnect());
  await connection.connect(credentials);
  connection.onClosed(new Error("connection lost"));
  assert.equal(connection.getSnapshot().status, "reconnecting");
  context.mock.timers.tick(2_000);
  await flush();
  assert.equal(attempts.length, 2);
  assert.deepEqual(connection.getSnapshot(), {
    status: "connected",
    error: null,
  });
});

test("manual disconnect cancels pending automatic retries", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const { connection, attempts } = fixture();
  await connection.connect(credentials);
  connection.onClosed(new Error("connection lost"));
  await connection.disconnect();
  context.mock.timers.tick(60_000);
  await flush();
  assert.equal(attempts.length, 1);
  assert.equal(connection.getSnapshot().status, "disconnected");
});

test("a stalled handshake times out and can retry", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const { connection, transport } = fixture();
  transport.connect = () => new Promise(() => {});
  context.after(() => connection.disconnect());
  const pending = connection.connect(credentials);
  await flush();
  context.mock.timers.tick(10_000);
  await pending;
  assert.equal(connection.getSnapshot().status, "reconnecting");
  assert.match(connection.getSnapshot().error!.message, /timed out/);
  transport.connect = async () => {};
  context.mock.timers.tick(2_000);
  await flush();
  assert.equal(connection.getSnapshot().status, "connected");
});

test("superseded handshakes finish before the next socket starts", async () => {
  const { connection, transport } = fixture();
  const attempts: string[] = [];
  let cancel: (() => void) | undefined;
  transport.connect = (url) => {
    attempts.push(url);
    return new Promise((resolve, reject) => {
      cancel = () => reject(new Error("cancelled"));
      if (url === "ws://new") resolve(undefined);
    });
  };
  transport.disconnect = async () => {
    cancel?.();
    cancel = undefined;
  };
  const previous = connection.connect(credentials);
  await flush();
  const next = connection.connect({ ...credentials, url: "ws://new" });
  await Promise.all([previous, next]);
  assert.deepEqual(attempts, [credentials.url, "ws://new"]);
  assert.equal(connection.getSnapshot().status, "connected");
  await connection.disconnect();
});

test("rapid connect-disconnect-connect cycles ignore stale attempts", async () => {
  const { connection, attempts } = fixture();
  const first = connection.connect(credentials);
  const disconnected = connection.disconnect();
  const last = connection.connect({ ...credentials, url: "ws://new" });
  await Promise.all([first, disconnected, last]);
  assert.deepEqual(attempts, ["ws://new"]);
  assert.equal(connection.getSnapshot().status, "connected");
  await connection.disconnect();
});

test("request timeouts reject and successful requests do not leave a timer", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const pending = withTimeout(new Promise(() => {}), 100, "request timed out");
  const rejected = assert.rejects(pending, /request timed out/);
  context.mock.timers.tick(100);
  await rejected;
  assert.equal(await withTimeout(Promise.resolve(42), 100, "unused"), 42);
  context.mock.timers.tick(1_000);
});
