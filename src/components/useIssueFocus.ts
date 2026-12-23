"use client";

import { useLayoutEffect, useRef } from "react";
import type { Direction } from "@/lib/order";

const rows = () => [...document.querySelectorAll<HTMLElement>("[data-issue]")];
/** Issue ids in the order they appear on screen. */
export const rowIds = () => rows().map((row) => row.dataset.issue!);
const opener = (row: Element | null | undefined) => row?.querySelector<HTMLElement>("[data-open]");

export const focusedRow = () => document.activeElement?.closest<HTMLElement>("[data-issue]") ?? null;
export const focusIssue = (id: string) => opener(rows().find((row) => row.dataset.issue === id))?.focus();

/** Moves focus to another issue. Returns false if there was nowhere to go. */
export function moveFocus(direction: Direction): boolean {
  const row = focusedRow();
  let next: HTMLElement | null | undefined;
  if (!row) next = rows()[0];
  else if (direction === "up" || direction === "down") {
    const all = rows();
    next = all[all.indexOf(row) + (direction === "down" ? 1 : -1)];
  } else {
    // Sideways goes to the same height in the next column that has cards.
    const groups = [...document.querySelectorAll("[data-group]")].filter((group) => group.querySelector("[data-issue]"));
    const group = row.closest("[data-group]")!;
    const index = [...group.querySelectorAll("[data-issue]")].indexOf(row);
    const cards = groups[groups.indexOf(group) + (direction === "right" ? 1 : -1)]?.querySelectorAll<HTMLElement>("[data-issue]");
    next = cards?.[Math.min(index, cards.length - 1)];
  }
  opener(next)?.focus();
  return Boolean(next);
}

/** What had focus when the last view closed: an issue, or a link in one of the menus. */
let carried: { issueId?: string; nav?: string } | null = null;

/** Switching between list and board rebuilds the page, which would drop focus. This puts it back. */
export function useCarryFocus() {
  useLayoutEffect(() => {
    if (carried?.issueId) focusIssue(carried.issueId);
    else if (carried?.nav) document.querySelector<HTMLElement>(`nav[aria-label="${carried.nav}"] [aria-current=page]`)?.focus();
    carried = null;
    // Runs just before the old view is removed, while it still has focus.
    return () => {
      const issueId = focusedRow()?.dataset.issue;
      const nav = document.activeElement?.closest("nav")?.ariaLabel ?? undefined;
      carried = { issueId, nav };
    };
  }, []);
}

/**
 * Keeps keyboard focus on an issue when it moves to another group, which rebuilds its row.
 * If the issue is gone, focus goes to the one that took its place.
 */
export function useKeepIssueFocus(changed: unknown) {
  const last = useRef<{ id: string; picker?: string; index: number }>(null);

  useLayoutEffect(() => {
    const remember = (event: FocusEvent | PointerEvent) => {
      const target = event.target as Element;
      const row = target.closest<HTMLElement>("[data-issue]");
      if (row)
        last.current = {
          id: row.dataset.issue!,
          picker: target.closest<HTMLElement>("[data-picker]")?.dataset.picker,
          index: rows().indexOf(row),
        };
      // Clicking or tabbing elsewhere means the user has left the issue.
      else if (!target.closest("dialog, [data-toast], [data-bulk]")) last.current = null;
    };
    document.addEventListener("focusin", remember);
    document.addEventListener("pointerdown", remember);
    return () => {
      document.removeEventListener("focusin", remember);
      document.removeEventListener("pointerdown", remember);
    };
  }, []);

  useLayoutEffect(() => {
    const previous = last.current;
    if (!previous || document.activeElement !== document.body) return;
    const all = rows();
    const same = all.find((row) => row.dataset.issue === previous.id);
    const picker = previous.picker && same?.querySelector<HTMLElement>(`[data-picker=${previous.picker}] > button`);
    (picker || opener(same ?? all[Math.min(previous.index, all.length - 1)]))?.focus();
  }, [changed]);
}
