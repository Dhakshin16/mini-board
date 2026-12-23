import { generateNKeysBetween } from "fractional-indexing";
import type { Issue, LabelId, PersonId, Priority, StatusId } from "./issues";

const ROWS: [string, StatusId, Priority, PersonId?, LabelId?][] = [
  ["Write the parity checklist", "done", "high", "you", "docs"],
  ["Set up colour and type tokens", "done", "medium", "mei", "design"],
  ["Undo a move after the filter has changed", "progress", "urgent", "you", "bug"],
  ["Save issues to IndexedDB", "todo", "high", "asha", "feature"],
  [
    "Check that a very long issue title is cut off neatly in the list and wraps inside a card on the board without pushing anything else out of place",
    "todo",
    "low",
  ],
  ["Move a card using only the keyboard", "backlog", "medium"],
  ["தமிழ், العربية and 🙂 in titles", "backlog", "none"],
];

/** First-run content. Fixed ids mean two tabs opening together cannot create duplicates. */
export function sampleIssues(): Issue[] {
  const keys = generateNKeysBetween(null, null, ROWS.length);
  const created = Date.UTC(2026, 11, 23);
  return ROWS.map(([title, statusId, priority, assigneeId = "none", labelId], index) => ({
    id: `sample-${index + 1}`,
    number: index + 1,
    title,
    description: "",
    statusId,
    priority,
    assigneeId,
    labelIds: labelId ? [labelId] : [],
    orderKey: keys[index],
    createdAt: created,
    updatedAt: created,
    deletedAt: null,
  }));
}
