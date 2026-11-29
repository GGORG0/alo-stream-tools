import { nextRotationIndex, type TickerEntry } from "../../lib/obs/ticker";
import logo from "../../assets/logo.svg";
import "./TickerItems.css";

const ITEM = "ticker-item";
const ITEM_MARK = "ticker-item-mark";
const ITEM_TAG = "ticker-item-tag";
const ITEM_RUN = "ticker-item-run";

/** Pixels per second the headlines travel. */
const SPEED = 110;

/** How long to wait for the stylesheet before trying to spawn again. */
const STYLE_RETRY_MS = 250;
const MAX_STYLE_RETRIES = 20;

export interface TickerEngineOptions {
  speed?: number;
  /** Called with the id of the headline that just started scrolling. */
  onPlaying?: (entryId: string) => void;
}

/**
 * Scrolls the rotation through the viewport. Every headline is one CSS
 * animation; the engine only decides when the next one is spawned and reports
 * what is on screen.
 */
export class TickerEngine {
  private readonly viewport: HTMLElement;
  private readonly speed: number;
  private readonly onPlaying: ((entryId: string) => void) | undefined;

  private rotation: readonly TickerEntry[] = [];
  private lastId: string | null = null;
  private readonly live = new Set<HTMLElement>();
  /** Headlines whose tail has not entered the bar yet. */
  private readonly pending = new Set<HTMLElement>();
  private frame = 0;
  private watching = false;
  private destroyed = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private styleRetries = 0;
  private warned = false;

  constructor(viewport: HTMLElement, options: TickerEngineOptions = {}) {
    this.viewport = viewport;
    this.speed = options.speed ?? SPEED;
    this.onPlaying = options.onPlaying;
  }

  /** Replace the rotation; whatever is on screen keeps playing. */
  setRotation(rotation: readonly TickerEntry[]): void {
    this.rotation = rotation;
    if (this.live.size === 0) this.next();
  }

  /** Drop everything on screen and start the rotation over from the top. */
  restart(): void {
    if (this.destroyed) return;

    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.watching = false;
    if (this.retryTimer !== null) clearTimeout(this.retryTimer);
    this.retryTimer = null;

    for (const node of this.live) node.remove();
    this.live.clear();
    this.pending.clear();
    this.lastId = null;
    this.styleRetries = 0;

    this.next();
  }

  destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.watching = false;
    if (this.retryTimer !== null) clearTimeout(this.retryTimer);
    this.retryTimer = null;
    for (const node of this.live) node.remove();
    this.live.clear();
    this.pending.clear();
  }

  private next(): void {
    if (this.destroyed) return;
    const { rotation } = this;
    if (rotation.length === 0) return;

    const entry = rotation[nextRotationIndex(rotation, this.lastId)];

    const node = this.createItem(entry);
    this.viewport.append(node);

    const viewportWidth = this.viewport.clientWidth;
    const itemWidth = node.offsetWidth;

    // Without the stylesheet (dev server reloading, CSS hot update) the item is
    // not positioned at all: it would look "already entered" and every spawn
    // would immediately request another one. Bail out instead of spinning.
    if (itemWidth === 0 || getComputedStyle(node).position !== "absolute") {
      this.abandon(node);
      return;
    }

    // Measure first, then start: the animation length depends on the width.
    const travel = viewportWidth + itemWidth;
    node.style.setProperty("--ticker-viewport", `${viewportWidth}px`);
    node.style.setProperty("--ticker-duration", `${travel / this.speed}s`);

    node.addEventListener("animationend", () => {
      // Safety net for when the watcher never saw the tail come in.
      const wasPending = this.pending.delete(node);
      node.remove();
      this.live.delete(node);
      if (wasPending) this.next();
    });

    node.classList.add(ITEM_RUN);

    // Stale keyframes (a style hot update that did not rebuild this engine)
    // would leave the headline parked off screen and the bar empty forever.
    if (getComputedStyle(node).animationName === "none") {
      this.abandon(node);
      return;
    }

    this.styleRetries = 0;
    this.warned = false;
    this.lastId = entry.id;
    this.live.add(node);
    this.pending.add(node);
    this.onPlaying?.(entry.id);
    this.watch();
  }

  /**
   * The stylesheet this engine baked into its nodes is gone: throw the node
   * away, clear whatever is stuck on screen and try again shortly.
   */
  private abandon(node: HTMLElement): void {
    node.remove();
    for (const stuck of this.live) stuck.remove();
    this.live.clear();
    this.pending.clear();

    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.watching = false;

    if (!this.warned) {
      this.warned = true;
      console.warn("[ticker] headline styles are missing, retrying");
    }
    this.retryLater();
  }

  /** Try again shortly, but give up instead of retrying forever. */
  private retryLater(): void {
    if (this.destroyed || this.retryTimer !== null) return;
    if (this.styleRetries >= MAX_STYLE_RETRIES) return;

    this.styleRetries += 1;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      if (this.live.size === 0) this.next();
    }, STYLE_RETRY_MS);
  }

  private createItem(entry: TickerEntry): HTMLElement {
    const node = document.createElement("div");
    node.className = ITEM;

    const mark = document.createElement("img");
    mark.className = ITEM_MARK;
    mark.src = logo;
    mark.alt = "";
    mark.draggable = false;
    node.append(mark);

    if (entry.tag) {
      const tag = document.createElement("span");
      tag.className = ITEM_TAG;
      tag.textContent = entry.tag;
      node.append(tag);
    }

    const text = document.createElement("span");
    text.textContent = entry.text;
    node.append(text);

    return node;
  }

  /**
   * Reads real rendered positions: once a headline's right edge is inside the
   * bar, the next one starts entering. That keeps the bar continuously filled.
   */
  private watch(): void {
    if (this.watching) return;
    this.watching = true;

    const step = () => {
      this.frame = 0;
      if (this.destroyed) {
        this.watching = false;
        return;
      }

      const edge = this.viewport.getBoundingClientRect().right;
      for (const node of this.pending) {
        if (node.getBoundingClientRect().right > edge + 0.5) continue;

        this.pending.delete(node);
        // At most one spawn per frame: even a broken layout can never turn this
        // into a synchronous loop that locks up the page.
        this.next();
        break;
      }

      if (this.pending.size > 0) {
        this.frame = requestAnimationFrame(step);
      } else {
        this.watching = false;
      }
    };

    this.frame = requestAnimationFrame(step);
  }
}
