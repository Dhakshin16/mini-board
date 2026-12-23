"use client";

import { Menu, X } from "lucide-react";
import { useRef } from "react";
import { SidebarNav } from "./SidebarNav";

/** Native <dialog>: the browser traps focus, closes on Escape and returns focus to the button. */
export function MobileNav() {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label="Open navigation"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className="grid size-touch place-items-center rounded-md text-muted hover:bg-hover"
      >
        <Menu aria-hidden size={18} />
      </button>
      <dialog
        ref={dialog}
        aria-label="Navigation"
        // A click whose target is the dialog itself landed on the backdrop.
        onClick={(event) => event.target === event.currentTarget && close()}
        className="drawer m-0 h-dvh max-h-none w-[min(300px,85vw)] max-w-none border-r border-line bg-panel text-text"
      >
        <div className="relative h-full">
          <SidebarNav onNavigate={close} />
          <button
            type="button"
            aria-label="Close navigation"
            onClick={close}
            className="absolute right-2 top-2 grid size-touch place-items-center rounded-md text-muted hover:bg-hover"
          >
            <X aria-hidden size={18} />
          </button>
        </div>
      </dialog>
    </div>
  );
}
