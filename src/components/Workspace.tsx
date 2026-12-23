"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { applyFilter, filterToSearch, isFiltered } from "@/lib/filter";
import { viewHref, type Issue, type StatusId, type View } from "@/lib/issues";
import { shortcutOf } from "@/lib/shortcuts";
import { buildActions, issueActions } from "./actions";
import { CommandMenu } from "./CommandMenu";
import { FilterBar, NoMatches } from "./FilterBar";
import { HelpSheet } from "./HelpSheet";
import { IssueBoard } from "./IssueBoard";
import { IssueForm } from "./IssueForm";
import { IssueList } from "./IssueList";
import { Skeleton } from "./Skeleton";
import { Toast } from "./Toast";
import { boardStore, useBoard } from "./useBoard";
import { useFilter } from "./useFilter";
import { focusedRow, focusIssue, useCarryFocus, useKeepIssueFocus } from "./useIssueFocus";
import { ViewHeader } from "./ViewHeader";

type Overlay =
  | { kind: "new"; statusId?: StatusId }
  | { kind: "edit"; issue: Issue }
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
  // Stable, so unchanged rows and cards are not drawn again.
  const open = useCallback(
    (id: string) => setOverlay({ kind: "edit", issue: boardStore.getState().issues[id] }),
    [],
  );
  const openMenu = () => setOverlay({ kind: "menu", issueId: focusedRow()?.dataset.issue });

  const actions = buildActions({
    visible: () => applyFilter(boardStore.getState().issues, filter),
    create: () => create(),
    toggleView: () => router.push(viewHref(view === "list" ? "board" : "list") + filterToSearch(filter)),
    openMenu,
    openHelp: () => setOverlay({ kind: "help" }),
  });

  useEffect(() => boardStore.getState().start(), []);

  // Asks before leaving while there are changes that are not on disk.
  const atRisk = useBoard((state) => state.saving !== "saved" && state.undoStack.length + state.redoStack.length > 0);
  useEffect(() => {
    if (!atRisk) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [atRisk]);

  useKeepIssueFocus(visible);
  useCarryFocus();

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

  const editing = overlay?.kind === "edit" ? overlay.issue : undefined;
  const props = { issues: visible, onCreate: create, onOpen: open };
  const close = () => setOverlay(null);
  const nothingMatches = isFiltered(filter) && Object.keys(visible).length === 0;

  return (
    <>
      <ViewHeader view={view} filter={filter} shown={Object.keys(visible).length} onCreate={() => create()} />
      <FilterBar filter={filter} onOpenMenu={openMenu} />
      <div className="min-h-0 flex-1">
        {!ready ? (
          <Skeleton view={view} />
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
