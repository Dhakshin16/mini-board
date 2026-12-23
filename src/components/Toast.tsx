"use client";

import { useEffect, useState } from "react";
import type { Notice } from "@/lib/store";
import { useBoard } from "./useBoard";

const SHOW_FOR = 5000;

/** Says what just happened and offers Undo. The status region stays mounted so screen readers hear changes. */
export function Toast() {
  const notice = useBoard((state) => state.notice);
  const undo = useBoard((state) => state.undo);
  const [dismissed, setDismissed] = useState<Notice | null>(null);
  const [held, setHeld] = useState(false);
  const visible = notice !== null && notice !== dismissed;

  // Waits while the pointer or keyboard is on it, so Undo never disappears from under the user.
  useEffect(() => {
    if (!notice || held) return;
    const timer = setTimeout(() => setDismissed(notice), SHOW_FOR);
    return () => clearTimeout(timer);
  }, [notice, held]);

  return (
    <div
      data-toast
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className={`fixed bottom-24 left-4 z-40 flex max-w-[calc(100vw-32px)] items-center gap-3 md:bottom-6 md:left-1/2 md:-translate-x-1/2 ${
        visible ? "rounded-lg border border-line bg-raised py-1 pr-1 pl-4 shadow-lg" : ""
      }`}
    >
      <p role="status" className={visible ? "py-2" : ""}>
        {visible && <span key={notice.id}>{notice.text}</span>}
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
