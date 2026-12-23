export const STATUSES = [
  { id: "backlog", name: "Backlog" },
  { id: "todo", name: "Todo" },
  { id: "progress", name: "In progress" },
  { id: "done", name: "Done" },
  { id: "cancelled", name: "Cancelled" },
] as const;

export type StatusId = (typeof STATUSES)[number]["id"];
export type Priority = "none" | "low" | "medium" | "high" | "urgent";

export interface Issue {
  id: string;
  key: string;
  title: string;
  statusId: StatusId;
  priority: Priority;
}

export const VIEWS = ["list", "board"] as const;
export type View = (typeof VIEWS)[number];
export const isView = (value: string): value is View => (VIEWS as readonly string[]).includes(value);

export const TEAM = { key: "PRA", name: "Practice" };
export const viewHref = (view: View) => `/team/${TEAM.key}/${view}`;

// Read-only placeholder data for block 2. Block 3 replaces it with the store.
export const SAMPLE_ISSUES: Issue[] = [
  { id: "1", key: "PRA-1", title: "Write the parity checklist", statusId: "done", priority: "high" },
  { id: "2", key: "PRA-2", title: "Set up colour and type tokens", statusId: "done", priority: "medium" },
  { id: "3", key: "PRA-3", title: "Undo a move after the filter has changed", statusId: "progress", priority: "urgent" },
  { id: "4", key: "PRA-4", title: "Save issues to IndexedDB", statusId: "todo", priority: "high" },
  {
    id: "5",
    key: "PRA-5",
    title: "Check that a very long issue title is cut off neatly in the list and wraps inside a card on the board without pushing anything else out of place",
    statusId: "todo",
    priority: "low",
  },
  { id: "6", key: "PRA-6", title: "Move a card using only the keyboard", statusId: "backlog", priority: "medium" },
  { id: "7", key: "PRA-7", title: "தமிழ், العربية and 🙂 in titles", statusId: "backlog", priority: "none" },
];
