"use client";

import { useEffect, useState } from "react";
import type { Issues } from "@/lib/issues";
import { useBoard } from "./useBoard";

const SHOW_FOR = 5000;

/** Says what just happened and offers Undo. The status region stays mounted so screen readers hear changes. */
export function Toast({ visibleIssues }: { visibleIssues: Issues }) {
  const issues = useBoard((state) => state.issues);
  const notice = useBoard((state) => state.notice);
  const undo = useBoard((state) => state.undo);
  const dismiss = useBoard((state) => state.dismiss);
  const [held, setHeld] = useState(false);
  const visible = notice !== null;

  // Explains why a card vanished when it no longer fits the filter.
  const hidden = notice?.ids.some((id) => issues[id]?.deletedAt === null && !visibleIssues[id]);

  // Waits while the pointer or keyboard is on it, so Undo never disappears from under the user.
  useEffect(() => {
    if (!notice || held) return;
    const timer = setTimeout(dismiss, SHOW_FOR);
    return () => clearTimeout(timer);
  }, [notice, held, dismiss]);

  return (
    <div
      data-toast
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className={`fixed bottom-24 left-4 z-40 flex max-w-[calc(100vw-32px)] items-center gap-3 md:bottom-6 md:left-1/2 md:-translate-x-1/2 md:[body:has([data-bulk])_&]:bottom-18 ${
        visible ? "rounded-lg border border-line bg-raised py-1 pr-1 pl-4 shadow-lg" : ""
      }`}
    >
      <p role="status" className={visible ? "py-2" : ""}>
        {visible && <span key={notice.id}>{notice.text}{hidden && ". Hidden by your filter"}</span>}
      </p>
      {visible && notice.undoable && (
        <button
          type="button"
          onClick={() => {
            setHeld(false);
            undo();
          }}
          className="h-touch rounded-md px-3 font-medium text-accent hover:bg-hover md:h-8"
        >
          Undo
        </button>
      )}
    </div>
  );
}
