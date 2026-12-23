"use client";

import { useEffect } from "react";
import type { View } from "@/lib/issues";
import { IssueBoard } from "./IssueBoard";
import { IssueList } from "./IssueList";
import { boardStore, useBoard } from "./useBoard";
import { ViewHeader } from "./ViewHeader";

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea"));

export function Workspace({ view }: { view: View }) {
  const ready = useBoard((state) => state.ready);
  const issues = useBoard((state) => state.issues);

  useEffect(() => boardStore.getState().start(), []);

  useEffect(() => {
    // Block 6 moves this into the shortcut registry.
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "z" || isTyping(event.target)) return;
      event.preventDefault();
      const { undo, redo } = boardStore.getState();
      if (event.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <ViewHeader view={view} />
      <div className="min-h-0 flex-1">
        {!ready ? <Skeleton /> : view === "list" ? <IssueList issues={issues} /> : <IssueBoard issues={issues} />}
      </div>
    </>
  );
}

/** Same row height as the real list, so nothing jumps. Appears only if loading takes over 150ms. */
function Skeleton() {
  return (
    <div role="status" className="skeleton">
      <span className="sr-only">Loading issues</span>
      {[60, 45, 70, 50, 35].map((width) => (
        <div key={width} aria-hidden className="flex h-touch items-center border-b border-line px-4 md:h-row">
          <div className="h-3 rounded-sm bg-hover" style={{ width: `${width}%` }} />
        </div>
      ))}
    </div>
  );
}
