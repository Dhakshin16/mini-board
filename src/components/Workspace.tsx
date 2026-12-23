"use client";

import { useEffect, useState } from "react";
import { moveIssue } from "@/lib/commands";
import type { StatusId, View } from "@/lib/issues";
import { stepFrom, type Direction } from "@/lib/order";
import { IssueBoard } from "./IssueBoard";
import { IssueForm } from "./IssueForm";
import { IssueList } from "./IssueList";
import { Toast } from "./Toast";
import { boardStore, useBoard } from "./useBoard";
import { focusedRow, focusIssue, moveFocus, useKeepIssueFocus } from "./useIssueFocus";
import { ViewHeader } from "./ViewHeader";

type Form = { kind: "new"; statusId?: StatusId } | { kind: "edit"; id: string };

export function Workspace({ view }: { view: View }) {
  const ready = useBoard((state) => state.ready);
  const issues = useBoard((state) => state.issues);
  const [form, setForm] = useState<Form | null>(null);
  const create = (statusId?: StatusId) => setForm({ kind: "new", statusId });

  useEffect(() => boardStore.getState().start(), []);
  useKeepIssueFocus(issues);

  // Block 6 turns this into the registry shared with the command menu and help sheet.
  useEffect(() => {
    const pick = (name: string) => {
      const button = focusedRow()?.querySelector<HTMLElement>(`[data-picker=${name}] > button`);
      button?.click();
      return Boolean(button);
    };
    const arrow = (direction: Direction) => focusedRow() !== null && moveFocus(direction);
    const move = (direction: Direction) => {
      const id = focusedRow()?.dataset.issue;
      if (!id) return false;
      boardStore.getState().run((all) => {
        const step = stepFrom(all, id, direction);
        return step && moveIssue(all, id, step.statusId, step.position, Date.now());
      });
    };
    const plain: Record<string, () => boolean | void> = {
      c: () => setForm({ kind: "new" }),
      j: () => moveFocus("down"),
      k: () => moveFocus("up"),
      s: () => pick("status"),
      p: () => pick("priority"),
      arrowdown: () => arrow("down"),
      arrowup: () => arrow("up"),
      arrowleft: () => arrow("left"),
      arrowright: () => arrow("right"),
    };
    const withCtrl: Record<string, () => boolean | void> = {
      z: () => boardStore.getState().undo(),
      "shift+z": () => boardStore.getState().redo(),
      "shift+arrowup": () => move("up"),
      "shift+arrowdown": () => move("down"),
      "shift+arrowleft": () => move("left"),
      "shift+arrowright": () => move("right"),
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing = event.isComposing || target.isContentEditable || target.matches("input, textarea, select");
      // An open dialog or menu handles its own keys.
      if (typing || event.altKey || document.querySelector("dialog[open], :popover-open")) return;
      const key = event.key.toLowerCase();
      const ctrl = event.ctrlKey || event.metaKey;
      const action = ctrl ? withCtrl[event.shiftKey ? `shift+${key}` : key] : event.shiftKey ? undefined : plain[key];
      if (action && action() !== false) event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const editing = form?.kind === "edit" ? issues[form.id] : undefined;
  const props = { issues, onCreate: create, onOpen: (id: string) => setForm({ kind: "edit", id }) };

  return (
    <>
      <ViewHeader view={view} onCreate={create} />
      <div className="min-h-0 flex-1">
        {!ready ? <Skeleton /> : view === "list" ? <IssueList {...props} /> : <IssueBoard {...props} />}
      </div>
      <Toast />
      {ready && form && (form.kind === "new" || editing) && (
        <IssueForm
          key={form.kind === "edit" ? form.id : "new"}
          issue={editing}
          statusId={form.kind === "new" ? form.statusId : undefined}
          onClose={(createdId) => {
            setForm(null);
            if (createdId) focusIssue(createdId);
          }}
        />
      )}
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
