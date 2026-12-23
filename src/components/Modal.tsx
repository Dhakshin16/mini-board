"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";

/** A native dialog that opens when mounted. Escape, an outside click or `ref.close()` ends it. */
export function Modal({
  ref,
  label,
  onClose,
  className,
  children,
}: {
  ref?: RefObject<HTMLDialogElement | null>;
  label: string;
  onClose: () => void;
  className: string;
  children: ReactNode;
}) {
  const own = useRef<HTMLDialogElement>(null);
  const dialog = ref ?? own;
  useEffect(() => dialog.current!.showModal(), [dialog]);
  return (
    <dialog
      ref={dialog}
      aria-label={label}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      className={`rounded-lg border border-line bg-raised text-text shadow-lg ${className}`}
    >
      {children}
    </dialog>
  );
}
