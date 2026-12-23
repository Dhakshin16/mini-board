"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { moveIssue } from "@/lib/commands";
import type { StatusId } from "@/lib/issues";
import type { Position } from "@/lib/order";
import { boardStore } from "./useBoard";

interface Target {
  statusId: StatusId;
  /** The visible card to drop above, or null for below the last one. */
  beforeId: string | null;
  position: Position;
}

export interface Drag {
  id: string;
  width: number;
  /** Where the floating card first appears. After that it is moved without re-rendering. */
  start: string;
  /** Null when the pointer is outside the board, where a drop does nothing. */
  target: Target | null;
}

const MOUSE_DISTANCE = 5;
const TOUCH_HOLD = 250;

function findTarget(board: HTMLElement, id: string, x: number, y: number): Target | null {
  const area = board.getBoundingClientRect();
  if (x < area.left || x > area.right || y < area.top || y > area.bottom) return null;
  const distance = (element: Element) => {
    const { left, right } = element.getBoundingClientRect();
    return Math.max(left - x, x - right, 0);
  };
  const columns = [...board.querySelectorAll<HTMLElement>("[data-status]")];
  const nearest = columns.reduce((best, item) => (distance(item) < distance(best) ? item : best));
  const cards = [...nearest.querySelectorAll<HTMLElement>("[data-issue]")].filter((card) => card.dataset.issue !== id);
  const below = cards.find((card) => {
    const { top, height } = card.getBoundingClientRect();
    return y < top + height / 2;
  });
  const beforeId = below?.dataset.issue ?? null;
  const last = cards.at(-1)?.dataset.issue;
  return {
    statusId: nearest.dataset.status as StatusId,
    beforeId,
    position: beforeId ? { before: beforeId } : last ? { after: last } : "end",
  };
}

/** Pixels to scroll this frame: faster the closer the pointer is to the edge. */
function edgeSpeed(value: number, start: number, end: number, zone: number) {
  if (value < start + zone) return -Math.ceil(Math.min(1, (start + zone - value) / zone) * 14);
  if (value > end - zone) return Math.ceil(Math.min(1, (value - end + zone) / zone) * 14);
  return 0;
}

/**
 * Dragging with pointer events, so mouse, pen and touch share one path. A mouse drag starts
 * after 5px. A touch drag starts after a short hold, so a swipe still scrolls.
 */
export function useCardDrag() {
  const [drag, setDrag] = useState<Drag | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const cancel = useRef<() => void>(undefined);

  useEffect(() => () => cancel.current?.(), []);

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    const card = event.currentTarget;
    if (event.button !== 0 || !event.isPrimary || (event.target as Element).closest("[data-picker], label")) return;
    cancel.current?.();

    const id = card.dataset.issue!;
    const touch = event.pointerType === "touch";
    const rect = card.getBoundingClientRect();
    const from = { x: event.clientX, y: event.clientY };
    let { x, y } = from;
    let active = false;
    let target: Target | null = null;
    let frame = 0;
    const listeners = new AbortController();
    const { signal } = listeners;
    const place = () => `translate(${x - from.x + rect.left}px, ${y - from.y + rect.top}px)`;

    function begin() {
      active = true;
      target = findTarget(board.current!, id, x, y);
      setDrag({ id, width: rect.width, start: place(), target });
      // Letting go also fires a click, which would open the issue. Swallow that one click.
      const swallow = new AbortController();
      const options = { capture: true, signal: swallow.signal };
      window.addEventListener("click", (click) => (click.stopPropagation(), click.preventDefault()), options);
      // The click follows the release at once. Often there is none, so stop waiting soon after.
      window.addEventListener("pointerup", () => setTimeout(() => swallow.abort(), 50), options);
      window.addEventListener("pointerdown", () => swallow.abort(), options);
      window.addEventListener("keydown", (key) => key.key !== "Escape" && swallow.abort(), options);
      frame = requestAnimationFrame(tick);
    }

    function stop() {
      listeners.abort();
      clearTimeout(hold);
      cancelAnimationFrame(frame);
      cancel.current = undefined;
      if (active) setDrag(null);
      active = false;
    }

    // Runs every frame, so the target stays right while the board scrolls under a still pointer.
    function tick() {
      const { issues, say } = boardStore.getState();
      if (!issues[id] || issues[id].deletedAt !== null) {
        stop();
        return say("This issue was deleted in another tab");
      }
      if (ghost.current) ghost.current.style.transform = place();
      const area = board.current!.getBoundingClientRect();
      const next = findTarget(board.current!, id, x, y);
      if (next) {
        board.current!.scrollLeft += edgeSpeed(x, area.left, area.right, 48);
        const list = board.current!.querySelector(`[data-status=${next.statusId}] ul`)!;
        const { top, bottom } = list.getBoundingClientRect();
        list.scrollTop += edgeSpeed(y, top, bottom, 40);
      }
      if (next?.statusId !== target?.statusId || next?.beforeId !== target?.beforeId)
        setDrag((current) => current && { ...current, target: next });
      target = next;
      frame = requestAnimationFrame(tick);
    }

    const hold = touch ? setTimeout(begin, TOUCH_HOLD) : undefined;
    cancel.current = stop;

    window.addEventListener(
      "pointermove",
      (move) => {
        if (move.pointerId !== event.pointerId) return;
        ({ clientX: x, clientY: y } = move);
        if (active || Math.hypot(x - from.x, y - from.y) < MOUSE_DISTANCE) return;
        if (touch) stop(); // Moved before the hold ended: this is a scroll.
        else begin();
      },
      { signal },
    );
    window.addEventListener(
      "pointerup",
      (up) => {
        if (up.pointerId !== event.pointerId) return;
        ({ clientX: x, clientY: y } = up);
        const drop = active ? findTarget(board.current!, id, x, y) : null;
        stop();
        if (drop)
          boardStore.getState().run((issues) => moveIssue(issues, id, drop.statusId, drop.position, Date.now()));
      },
      { signal },
    );
    window.addEventListener("pointercancel", stop, { signal });
    window.addEventListener("blur", stop, { signal });
    window.addEventListener(
      "keydown",
      (key) => {
        if (!active) return;
        // No other shortcut may run in the middle of a drag.
        key.stopPropagation();
        key.preventDefault();
        if (key.key === "Escape") stop();
      },
      { capture: true, signal },
    );
    // Without these, touch scrolls the page or opens the long-press menu during a drag.
    window.addEventListener("touchmove", (move) => active && move.preventDefault(), { passive: false, signal });
    window.addEventListener("contextmenu", (menu) => touch && menu.preventDefault(), { signal });
  }, []);

  return { drag, board, ghost, onPointerDown };
}
