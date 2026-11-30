import type { TickerEntry } from "../../lib/ticker.ts";
import logo from "../../assets/logo.svg";
import css from "./Ticker.module.css";

export function createTickerItem(entry: TickerEntry): HTMLElement {
  const node = document.createElement("div");
  node.className = css.item;
  const mark = document.createElement("img");
  mark.className = css.mark;
  mark.src = logo;
  mark.alt = "";
  mark.draggable = false;
  node.append(mark);

  if (entry.tag) {
    const tag = document.createElement("span");
    tag.className = css.tag;
    tag.textContent = entry.tag;
    node.append(tag);
  }
  const text = document.createElement("span");
  text.textContent = entry.text;
  node.append(text);
  return node;
}
