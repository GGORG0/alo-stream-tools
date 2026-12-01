import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isWebSocketUrl,
  parseStoredCredentials,
} from "../src/lib/obs/credentials.ts";

test("WebSocket URL validation checks the host, port, protocol and unsupported URL parts", () => {
  for (const url of [
    "ws://localhost:4455",
    "wss://obs.example/socket?token=abc",
    " ws://127.0.0.1:4455 ",
    "ws://[::1]:4455",
  ]) {
    assert.equal(isWebSocketUrl(url), true, url);
  }
  for (const url of [
    "",
    "ws://",
    "http://localhost",
    "ws://host:99999",
    "ws://bad host",
    "ws://user:password@host",
    "ws://host#fragment",
  ]) {
    assert.equal(isWebSocketUrl(url), false, url);
  }
});

test("stored credentials ignore corrupt data and normalize the URL", () => {
  for (const raw of [
    undefined,
    "",
    "bad JSON",
    "null",
    "[]",
    '{"url":"invalid","password":""}',
    '{"url":"ws://host","password":1}',
  ]) {
    assert.equal(parseStoredCredentials(raw), null);
  }
  assert.deepEqual(
    parseStoredCredentials(
      '{"url":" ws://localhost:4455 ","password":" secret "}',
    ),
    {
      url: "ws://localhost:4455",
      password: " secret ",
    },
  );
});
