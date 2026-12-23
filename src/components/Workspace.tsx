"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { applyFilter, filterToSearch, isFiltered } from "@/lib/filter";
import { viewHref, type StatusId, type View } from "@/lib/issues";
import { shortcutOf } from "@/lib/shortcuts";
import { buildActions, issueActions } from "./actions";
import { CommandMenu } from "./CommandMenu";
import { FilterBar, NoMatches } from "./FilterBar";
import { HelpSheet } from "./HelpSheet";
import { IssueBoard } from "./IssueBoard";
import { IssueForm } from "./IssueForm";
import { IssueList } from "./IssueList";
import { Toast } from "./Toast";
import { boardStore, useBoard } from "./useBoard";
import { useFilter } from "./useFilter";
import { focusedRow, focusIssue, useKeepIssueFocus } from "./useIssueFocus";
import { ViewHeader } from "./ViewHeader";

type Overlay =
  | { kind: "new"; statusId?: StatusId }
  | { kind: "edit"; id: string }
  | { kind: "menu"; issueId?: string }
  | { kind: "help" };

export function Workspace({ view }: { view: View }) {
  const router = useRouter();
  const ready = useBoard((state) => state.ready);
  const issues = useBoard((state) => state.issues);
  const filter = useFilter();
  const visible = useMemo(() => applyFilter(issues, filter), [issues, filter]);
  const [overlay, setOverlay] = useState<Overlay | null>(null);

  const create = (statusId?: StatusId) => setOverlay({ kind: "new", statusId });
  const open = (id: string) => setOverlay({ kind: "edit", id });
  const openMenu = () => setOverlay({ kind: "menu", issueId: focusedRow()?.dataset.issue });

  const actions = buildActions({
    visible: () => applyFilter(boardStore.getState().issues, filter),
    create: () => create(),
    toggleView: () => router.push(viewHref(view === "list" ? "board" : "list") + filterToSearch(filter)),
    openMenu,
    openHelp: () => setOverlay({ kind: "help" }),
  });

  useEffect(() => boardStore.getState().start(), []);
  useKeepIssueFocus(visible);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // An open dialog or menu handles its own keys.
      if (event.isComposing || event.altKey || document.querySelector("dialog[open], :popover-open")) return;
      const target = event.target as HTMLElement;
      const typing = target.isContentEditable || target.matches("input, textarea, select");
      const shortcut = shortcutOf(event);
      const action = actions.find((item) => item.keys?.includes(shortcut) && (!typing || item.whileTyping));
      if (action && action.run(shortcut) !== false) event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const editing = overlay?.kind === "edit" ? issues[overlay.id] : undefined;
  const props = { issues: visible, onCreate: create, onOpen: open };
  const close = () => setOverlay(null);
  const nothingMatches = isFiltered(filter) && Object.keys(visible).length === 0;

  return (
    <>
      <ViewHeader view={view} filter={filter} shown={Object.keys(visible).length} onCreate={() => create()} />
      <FilterBar filter={filter} onOpenMenu={openMenu} />
      <div className="min-h-0 flex-1">
        {!ready ? (
          <Skeleton />
        ) : nothingMatches ? (
          <NoMatches />
        ) : view === "list" ? (
          <IssueList {...props} />
        ) : (
          <IssueBoard {...props} />
        )}
      </div>
      <Toast visibleIssues={visible} />
      {ready && (overlay?.kind === "new" || editing) && (
        <IssueForm
          key={editing?.id ?? "new"}
          issue={editing}
          statusId={overlay?.kind === "new" ? overlay.statusId : undefined}
          onClose={(createdId) => {
            close();
            if (createdId) focusIssue(createdId);
          }}
        />
      )}
      {overlay?.kind === "menu" && (
        <CommandMenu
          actions={[...issueActions(issues, overlay.issueId, open), ...actions]}
          issues={issues}
          onOpen={open}
          onClose={close}
        />
      )}
      {overlay?.kind === "help" && <HelpSheet actions={actions} onClose={close} />}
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
