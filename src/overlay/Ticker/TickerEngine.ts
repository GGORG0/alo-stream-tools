import { nextRotationIndex, type TickerEntry } from "../../lib/ticker.ts";

const SPEED_PX_PER_SECOND = 110;

interface PlayingItem {
  node: HTMLElement;
  animation: Animation;
  enteredAt: number;
  width: number;
}

export class TickerEngine {
  private readonly viewport: HTMLElement;
  private readonly createItem: (entry: TickerEntry) => HTMLElement;
  private readonly onPlaying: (entryId: string | null) => void;
  private rotation: readonly TickerEntry[] = [];
  private lastId: string | null = null;
  private readonly items = new Set<PlayingItem>();
  private entering: PlayingItem | null = null;
  private frame = 0;
  private viewportWidth = 0;
  private destroyed = false;

  constructor(
    viewport: HTMLElement,
    createItem: (entry: TickerEntry) => HTMLElement,
    onPlaying: (entryId: string | null) => void,
  ) {
    this.viewport = viewport;
    this.createItem = createItem;
    this.onPlaying = onPlaying;
  }

  setRotation(rotation: readonly TickerEntry[]): void {
    this.rotation = rotation;
    if (this.entering === null) this.next();
  }

  restart(): void {
    this.clear();
    this.lastId = null;
    this.next();
    if (this.items.size === 0) this.onPlaying(null);
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.clear();
    this.onPlaying(null);
  }

  private clear(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    for (const { node, animation } of this.items) {
      animation.cancel();
      node.remove();
    }
    this.items.clear();
    this.entering = null;
  }

  private next(): void {
    if (this.destroyed || this.rotation.length === 0) return;
    const entry = this.rotation[nextRotationIndex(this.rotation, this.lastId)];
    const node = this.createItem(entry);
    this.viewport.append(node);
    const width = node.offsetWidth;
    this.resize();
    const animation = node.animate(this.keyframes(width), {
      duration: this.duration(width),
      fill: "forwards",
    });
    const item = {
      node,
      animation,
      enteredAt: (width / SPEED_PX_PER_SECOND) * 1000,
      width,
    };
    this.items.add(item);
    this.entering = item;
    this.lastId = entry.id;
    animation.onfinish = () => {
      node.remove();
      this.items.delete(item);
      if (this.items.size === 0) this.onPlaying(null);
    };
    this.onPlaying(entry.id);
    if (!this.frame) this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (): void => {
    this.frame = 0;
    const item = this.entering;
    if (this.destroyed) return;
    this.resize();
    // Spawn when the previous item's tail enters the viewport. Animation time
    // is local to the ticker, so the strip's slide transition cannot affect it.
    if (item && Number(item.animation.currentTime) >= item.enteredAt) {
      this.entering = null;
      this.next();
    }
    if (this.items.size > 0 && !this.frame)
      this.frame = requestAnimationFrame(this.tick);
  };

  private keyframes(width: number): Keyframe[] {
    return [
      { transform: "translateX(0)" },
      { transform: `translateX(${-this.viewportWidth - width}px)` },
    ];
  }

  private duration(width: number): number {
    return ((this.viewportWidth + width) / SPEED_PX_PER_SECOND) * 1000;
  }

  private resize(): void {
    const width = this.viewport.clientWidth;
    if (width === this.viewportWidth) return;
    this.viewportWidth = width;
    for (const item of this.items) {
      const effect = item.animation.effect as KeyframeEffect;
      effect.setKeyframes(this.keyframes(item.width));
      effect.updateTiming({ duration: this.duration(item.width) });
    }
  }
}
