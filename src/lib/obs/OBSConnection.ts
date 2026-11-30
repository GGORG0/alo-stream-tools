import { withTimeout } from "../withTimeout.ts";
import { toError } from "../validation.ts";

export type OBSConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "reconnecting";

export interface OBSCredentials {
  url: string;
  password: string;
}

interface Transport {
  connect: (url: string, password?: string) => Promise<unknown>;
  disconnect: () => Promise<void>;
}

interface ConnectionSnapshot {
  status: OBSConnectionStatus;
  error: Error | null;
}

const RETRY_DELAY_MS = 2_000;
const CONNECT_TIMEOUT_MS = 10_000;

export class OBSConnection {
  private readonly transport: Transport;
  private readonly maxReconnectDelay: number;
  private snapshot: ConnectionSnapshot = {
    status: "disconnected",
    error: null,
  };
  private readonly listeners = new Set<() => void>();
  private target: OBSCredentials | null = null;
  private generation = 0;
  private retries = 0;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private queue = Promise.resolve();

  constructor(transport: Transport, maxReconnectDelay = 30_000) {
    this.transport = transport;
    this.maxReconnectDelay = maxReconnectDelay;
  }

  getSnapshot = (): ConnectionSnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private publish(
    status: OBSConnectionStatus,
    error: Error | null = null,
  ): void {
    this.snapshot = { status, error };
    for (const listener of this.listeners) listener();
  }

  connect = (target: OBSCredentials): Promise<void> => {
    this.target = target;
    this.retries = 0;
    return this.attempt();
  };

  private attempt(): Promise<void> {
    const target = this.target;
    if (target === null) return Promise.resolve();
    const generation = ++this.generation;
    clearTimeout(this.retryTimer);
    this.publish(this.retries > 0 ? "reconnecting" : "connecting");

    // Cancel a pending handshake before queuing the next one. Never allow two
    // connect() calls to manipulate the client's socket at the same time.
    const closed = this.transport.disconnect().catch(() => {});
    this.queue = this.queue.then(async () => {
      await closed;
      if (generation !== this.generation) return;
      try {
        await withTimeout(
          this.transport.connect(target.url, target.password || undefined),
          CONNECT_TIMEOUT_MS,
          "OBS connection timed out",
        );
        if (generation !== this.generation) return;
        this.retries = 0;
        this.publish("connected");
      } catch (error) {
        if (generation !== this.generation) return;
        await this.transport.disconnect().catch(() => {});
        if (generation !== this.generation) return;
        this.scheduleRetry(toError(error));
      }
    });
    return this.queue;
  }

  onClosed = (error: Error): void => {
    if (this.snapshot.status === "connected") this.scheduleRetry(error);
  };

  private scheduleRetry(error: Error): void {
    if (this.target === null) return;
    const delay = Math.min(
      RETRY_DELAY_MS * 2 ** this.retries,
      this.maxReconnectDelay,
    );
    this.retries++;
    this.publish("reconnecting", error);
    this.retryTimer = setTimeout(() => {
      void this.attempt();
    }, delay);
  }

  disconnect = async (): Promise<void> => {
    this.target = null;
    this.generation++;
    this.retries = 0;
    clearTimeout(this.retryTimer);
    this.publish("disconnected");
    await this.transport.disconnect().catch(() => {});
  };
}
