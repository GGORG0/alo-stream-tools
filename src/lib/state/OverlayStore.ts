import { DEFAULT_OVERLAY_STATE, type OverlayState } from "../overlay.ts";
import { toError } from "../validation.ts";

export type OverlayStatePatch =
  | Partial<OverlayState>
  | ((current: OverlayState) => Partial<OverlayState>);

interface OverlayPersistence {
  read: () => Promise<OverlayState | null>;
  write: (state: OverlayState) => Promise<unknown>;
  broadcast: (state: OverlayState) => Promise<unknown>;
}

export interface OverlaySnapshot {
  state: OverlayState;
  loading: boolean;
  saving: boolean;
  error: Error | null;
}

export class OverlayStore {
  private snapshot: OverlaySnapshot = {
    state: DEFAULT_OVERLAY_STATE,
    loading: true,
    saving: false,
    error: null,
  };
  private readonly listeners = new Set<() => void>();
  private queue = Promise.resolve();
  private generation = 0;
  private revision = 0;
  private connected = false;

  private readonly persistence: OverlayPersistence;

  constructor(persistence: OverlayPersistence) {
    this.persistence = persistence;
  }

  getSnapshot = (): OverlaySnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private publish(patch: Partial<OverlaySnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const listener of this.listeners) listener();
  }

  async connect(): Promise<void> {
    this.connected = true;
    const generation = ++this.generation;
    const revision = this.revision;
    this.publish({ loading: true, saving: false, error: null });
    try {
      const state = await this.persistence.read();
      if (generation !== this.generation || revision !== this.revision) return;
      this.publish({ state: state ?? DEFAULT_OVERLAY_STATE });
    } catch (error) {
      if (generation === this.generation)
        this.publish({ error: toError(error) });
    } finally {
      if (generation === this.generation) this.publish({ loading: false });
    }
  }

  disconnect(): void {
    this.connected = false;
    this.generation++;
    this.publish({ loading: true, saving: false });
  }

  receive(state: OverlayState): void {
    if (!this.connected) return;
    this.revision++;
    this.publish({ state });
  }

  // A persisted edit is successful even if notifying other clients fails.
  update = (patch: OverlayStatePatch): Promise<boolean> => {
    const generation = this.generation;
    // OBS has no compare-and-swap operation. Serialize this client's edits;
    // separate controllers should still avoid editing the same state at once.
    const result = this.queue.then(async () => {
      if (!this.connected || generation !== this.generation) return false;
      let saved = false;
      this.publish({ saving: true, error: null });
      try {
        const stored = await this.persistence.read();
        if (generation !== this.generation) return false;
        const current = stored ?? this.snapshot.state;
        const state = {
          ...current,
          ...(typeof patch === "function" ? patch(current) : patch),
        };
        await this.persistence.write(state);
        saved = true;
        if (generation !== this.generation) return saved;
        this.revision++;
        this.publish({ state });
        await this.persistence.broadcast(state);
      } catch (error) {
        if (generation === this.generation)
          this.publish({ error: toError(error) });
      } finally {
        if (generation === this.generation) this.publish({ saving: false });
      }
      return saved;
    });
    this.queue = result.then(() => {});
    return result;
  };
}
