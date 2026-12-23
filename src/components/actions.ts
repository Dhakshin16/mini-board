import { deleteIssues, describe, editIssues, moveIssue, toggleLabel, type IssueEdit } from "@/lib/commands";
import { NO_FILTER } from "@/lib/filter";
import { LABELS, PEOPLE, PRIORITIES, STATUSES, type Issue, type Issues } from "@/lib/issues";
import { stepFrom, type Direction } from "@/lib/order";
import { boardStore } from "./useBoard";
import { setFilter } from "./useFilter";
import { focusedRow, moveFocus, rowIds } from "./useIssueFocus";
import { selection } from "./useSelection";

/** Headings on the help sheet, in order. */
export const GROUPS = ["This issue", "Select", "Issues", "Move around", "View"] as const;

export interface Action {
  id: string;
  title: string;
  group: (typeof GROUPS)[number] | "Selected issues";
  keys?: string[];
  /** Returns false when there was nothing to do, so the browser keeps the key. */
  run: (key?: string) => boolean | void;
  /** Left out of the command menu, because it only makes sense as a key. */
  keyOnly?: boolean;
  /** Also works while the cursor is in a text box. */
  whileTyping?: boolean;
}

interface Handlers {
  /** The issues on screen. Read when an action runs, so it is never out of date. */
  visible: () => Issues;
  create: () => void;
  toggleView: () => void;
  openMenu: () => void;
  openHelp: () => void;
}

/** The one list of shortcuts. The key handler, command menu and help sheet all read it. */
export function buildActions({ visible, create, toggleView, openMenu, openHelp }: Handlers): Action[] {
  // Opens the menu for the selected issues, or for the focused one when nothing is selected.
  const pick = (name: string) => {
    const place = document.querySelector("[data-bulk]") ?? focusedRow();
    const button = place?.querySelector<HTMLElement>(`[data-picker=${name}] > button`);
    button?.click();
    return Boolean(button);
  };
  // Without a focused issue, arrow keys keep scrolling the page.
  const go = (direction: Direction) => (key?: string) =>
    key?.startsWith("arrow") && !focusedRow() ? false : moveFocus(direction);
  const toggle = () => {
    const id = focusedRow()?.dataset.issue;
    if (!id) return false;
    selection.getState().toggle(id);
  };
  const extend = (direction: Direction) => () => {
    const from = focusedRow()?.dataset.issue;
    if (!from) return false;
    const { ids, selectTo } = selection.getState();
    if (!ids.has(from)) selectTo(from, rowIds());
    if (moveFocus(direction)) selectTo(focusedRow()!.dataset.issue!, rowIds());
  };
  const move = (direction: Direction) => () => {
    const id = focusedRow()?.dataset.issue;
    if (!id) return false;
    const step = stepFrom(visible(), id, direction);
    if (step) boardStore.getState().run((all) => moveIssue(all, id, step.statusId, step.position, Date.now()));
  };

  return [
    { id: "open", title: "Open issue", group: "This issue", keys: ["enter"], keyOnly: true, run: () => false },
    { id: "status", title: "Change status", group: "This issue", keys: ["s"], keyOnly: true, run: () => pick("status") },
    { id: "priority", title: "Change priority", group: "This issue", keys: ["p"], keyOnly: true, run: () => pick("priority") },
    { id: "assignee", title: "Change assignee", group: "This issue", keys: ["a"], keyOnly: true, run: () => pick("assignee") },
    { id: "label", title: "Change labels", group: "This issue", keys: ["l"], keyOnly: true, run: () => pick("label") },
    { id: "move-up", title: "Move up", group: "This issue", keys: ["mod+shift+arrowup"], keyOnly: true, run: move("up") },
    { id: "move-down", title: "Move down", group: "This issue", keys: ["mod+shift+arrowdown"], keyOnly: true, run: move("down") },
    { id: "move-left", title: "Move to previous status", group: "This issue", keys: ["mod+shift+arrowleft"], keyOnly: true, run: move("left") },
    { id: "move-right", title: "Move to next status", group: "This issue", keys: ["mod+shift+arrowright"], keyOnly: true, run: move("right") },
    { id: "select", title: "Select or deselect", group: "Select", keys: ["x"], keyOnly: true, run: toggle },
    { id: "extend-down", title: "Extend selection down", group: "Select", keys: ["shift+j", "shift+arrowdown"], keyOnly: true, run: extend("down") },
    { id: "extend-up", title: "Extend selection up", group: "Select", keys: ["shift+k", "shift+arrowup"], keyOnly: true, run: extend("up") },
    { id: "select-all", title: "Select all issues shown", group: "Select", keys: ["mod+a"], run: () => selection.getState().selectAll(rowIds()) },
    { id: "deselect", title: "Clear selection", group: "Select", keys: ["escape"], keyOnly: true, run: () => selection.getState().clear() },
    { id: "create", title: "New issue", group: "Issues", keys: ["c"], run: create },
    { id: "undo", title: "Undo", group: "Issues", keys: ["mod+z"], run: () => boardStore.getState().undo() },
    { id: "redo", title: "Redo", group: "Issues", keys: ["mod+shift+z"], run: () => boardStore.getState().redo() },
    { id: "next", title: "Next issue", group: "Move around", keys: ["j", "arrowdown"], keyOnly: true, run: go("down") },
    { id: "previous", title: "Previous issue", group: "Move around", keys: ["k", "arrowup"], keyOnly: true, run: go("up") },
    { id: "left", title: "Column to the left", group: "Move around", keys: ["arrowleft"], keyOnly: true, run: go("left") },
    { id: "right", title: "Column to the right", group: "Move around", keys: ["arrowright"], keyOnly: true, run: go("right") },
    { id: "menu", title: "Command menu", group: "View", keys: ["mod+k"], keyOnly: true, whileTyping: true, run: openMenu },
    { id: "search", title: "Search issues", group: "View", keys: ["/"], run: () => document.querySelector<HTMLElement>("[type=search]")?.focus() },
    { id: "clear", title: "Clear search and filters", group: "View", run: () => setFilter(NO_FILTER) },
    { id: "view", title: "Switch between list and board", group: "View", keys: ["v"], run: toggleView },
    { id: "help", title: "Keyboard shortcuts", group: "View", keys: ["?"], run: openHelp },
  ];
}

/** Commands for the selected issues, or for the one that was focused when the menu opened. */
export function issueActions(issues: Issue[], open: (id: string) => void): Action[] {
  if (issues.length === 0) return [];
  const name = describe(issues);
  const group = issues.length === 1 ? "This issue" : "Selected issues";
  const ids = issues.map((issue) => issue.id);
  const { run } = boardStore.getState();
  const edit = (change: IssueEdit) => () => run((all) => editIssues(all, ids, change, Date.now()));
  return [
    ...(issues.length === 1 ? [{ id: "edit", title: `Open ${name}`, group, run: () => open(ids[0]) } as const] : []),
    ...STATUSES.filter((status) => issues.some((issue) => issue.statusId !== status.id)).map(
      (status): Action => ({ id: `to-${status.id}`, title: `Move ${name} to ${status.name}`, group, run: edit({ statusId: status.id }) }),
    ),
    ...PRIORITIES.filter((priority) => issues.some((issue) => issue.priority !== priority.id)).map(
      (priority): Action => ({ id: `set-${priority.id}`, title: `Set ${name} priority to ${priority.name}`, group, run: edit({ priority: priority.id }) }),
    ),
    ...PEOPLE.filter((person) => issues.some((issue) => issue.assigneeId !== person.id)).map(
      (person): Action => ({
        id: `assign-${person.id}`,
        title: person.id === "none" ? `Unassign ${name}` : `Assign ${name} to ${person.name}`,
        group,
        run: edit({ assigneeId: person.id }),
      }),
    ),
    ...LABELS.map((label): Action => {
      const all = issues.every((issue) => issue.labelIds.includes(label.id));
      return {
        id: `label-${label.id}`,
        title: all ? `Remove label ${label.name} from ${name}` : `Add label ${label.name} to ${name}`,
        group,
        run: () => run((current) => toggleLabel(current, ids, label.id, Date.now())),
      };
    }),
    { id: "delete", title: `Delete ${name}`, group, run: () => run((all) => deleteIssues(all, ids, Date.now())) },
  ];
}
