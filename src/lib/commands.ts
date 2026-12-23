import type { z } from "zod";
import {
  assigneeSchema,
  issueKey,
  issueSchema,
  labelName,
  labelsSchema,
  personName,
  statusName,
  withLabel,
  type Issue,
  type Issues,
  type LabelId,
  type StatusId,
} from "./issues";
import { column, keyAt, type Position } from "./order";

type Patch = Partial<Omit<Issue, "id" | "number" | "createdAt">>;

type Change =
  | { kind: "create"; issue: Issue }
  | { kind: "remove"; issue: Issue }
  | { kind: "update"; id: string; from: Patch; to: Patch };

/**
 * Every edit in the app is one of these. A bulk edit is one command, so one undo reverses it.
 * Each issue appears at most once in `changes`, so their order does not matter.
 */
export interface Command {
  label: string;
  changes: Change[];
}

/** Compares by content, because a list of labels is a new array after a reload or a message from another tab. */
export const same = (a: unknown, b: unknown) =>
  Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((item, index) => item === b[index]) : a === b;

export function apply(issues: Issues, command: Command): Issues {
  const next: Record<string, Issue> = { ...issues };
  for (const change of command.changes) {
    if (change.kind === "create") next[change.issue.id] = change.issue;
    else if (change.kind === "remove") delete next[change.issue.id];
    else {
      const current = next[change.id];
      if (!current) continue;
      // Only touch fields that still hold the value we expect. This stops an undo
      // from overwriting a newer edit made in another tab.
      const safe = Object.entries(change.to).filter(
        ([field]) => same(current[field as keyof Patch], change.from[field as keyof Patch]),
      );
      next[change.id] = { ...current, ...Object.fromEntries(safe) };
    }
  }
  return next;
}

export function invert(command: Command): Command {
  return {
    label: command.label,
    changes: command.changes.map((change): Change => {
      if (change.kind === "create") return { kind: "remove", issue: change.issue };
      if (change.kind === "remove") return { kind: "create", issue: change.issue };
      return { kind: "update", id: change.id, from: change.to, to: change.from };
    }),
  };
}

export const changedIds = (command: Command) =>
  command.changes.map((change) => (change.kind === "update" ? change.id : change.issue.id));

/** Records only the fields that really change. Returns null when nothing does. */
function patchIssue(issue: Issue, patch: Patch, now: number): Change | null {
  const fields = (Object.keys(patch) as (keyof Patch)[]).filter((field) => !same(patch[field], issue[field]));
  if (fields.length === 0) return null;
  const from: Patch = { updatedAt: issue.updatedAt };
  const to: Patch = { updatedAt: now };
  for (const field of fields) {
    Object.assign(from, { [field]: issue[field] });
    Object.assign(to, { [field]: patch[field] });
  }
  return { kind: "update", id: issue.id, from, to };
}

const live = (issues: Issues, ids: string[]) =>
  [...new Set(ids)].map((id) => issues[id]).filter((issue): issue is Issue => issue !== undefined && issue.deletedAt === null);

/** "PRA-4", or "3 issues". */
export const describe = (list: Issue[]) => (list.length === 1 ? issueKey(list[0]) : `${list.length} issues`);

function command(label: string, changes: (Change | null)[]): Command | null {
  const real = changes.filter((change) => change !== null);
  return real.length === 0 ? null : { label, changes: real };
}

// Builders. Each returns null when there is nothing to do, so undo history has no empty steps.

export type NewIssue = Pick<Issue, "title"> & Partial<Pick<Issue, "description" | "statusId" | "priority" | "assigneeId" | "labelIds">>;

/** Throws a ZodError if the title is empty or too long. */
export function createIssue(issues: Issues, input: NewIssue, id: string, now: number): Command {
  const statusId = input.statusId ?? "backlog";
  const issue = issueSchema.parse({
    id,
    number: Math.max(0, ...Object.values(issues).map((existing) => existing.number)) + 1,
    title: input.title,
    description: input.description ?? "",
    statusId,
    priority: input.priority ?? "none",
    assigneeId: input.assigneeId,
    labelIds: input.labelIds,
    orderKey: keyAt(issues, statusId, "end"),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  });
  return { label: `Created ${issueKey(issue)}`, changes: [{ kind: "create", issue }] };
}

// Uses the schemas without defaults: a default here would reset the field on every other edit.
const editable = issueSchema
  .pick({ title: true, description: true, priority: true, statusId: true })
  .extend({ assigneeId: assigneeSchema, labelIds: labelsSchema })
  .partial();
export type IssueEdit = z.infer<typeof editable>;

/**
 * Edits one or many issues as one undo step. An issue that changes status goes to the end of
 * its new column. Throws a ZodError if the new title is empty or too long.
 */
export function editIssues(issues: Issues, ids: string[], edit: IssueEdit, now: number): Command | null {
  const { statusId, ...fields } = editable.parse(edit);
  let working = issues;
  const edited: Issue[] = [];
  const changes = live(issues, ids).map((issue) => {
    const patch: Patch = { ...fields };
    if (statusId && statusId !== issue.statusId) {
      patch.statusId = statusId;
      patch.orderKey = keyAt(working, statusId, "end");
    }
    const change = patchIssue(issue, patch, now);
    if (change) {
      edited.push(issue);
      // Apply as we go, so the next issue is placed after this one.
      working = apply(working, { label: "", changes: [change] });
    }
    return change;
  });
  const names = describe(edited);
  const [field, ...others] = Object.keys(edit);
  let text = `Edited ${names}`;
  if (others.length === 0 && field === "statusId") text = `Moved ${names} to ${statusName(statusId!)}`;
  if (others.length === 0 && field === "assigneeId")
    text = edit.assigneeId === "none" ? `Unassigned ${names}` : `Assigned ${names} to ${personName(edit.assigneeId!)}`;
  return command(text, changes);
}

/** Adds the label to every issue. If they all have it already, removes it from them instead. */
export function toggleLabel(issues: Issues, ids: string[], label: LabelId, now: number): Command | null {
  const list = live(issues, ids);
  const on = !list.every((issue) => issue.labelIds.includes(label));
  const affected = list.filter((issue) => issue.labelIds.includes(label) !== on);
  const text = on ? `Added ${labelName(label)} to` : `Removed ${labelName(label)} from`;
  return command(
    `${text} ${describe(affected)}`,
    affected.map((issue) => patchIssue(issue, { labelIds: withLabel(issue.labelIds, label, on) }, now)),
  );
}

export const setStatus = (issues: Issues, ids: string[], statusId: StatusId, now: number) =>
  editIssues(issues, ids, { statusId }, now);

export function moveIssue(
  issues: Issues,
  id: string,
  statusId: StatusId,
  position: Position,
  now: number,
): Command | null {
  const [issue] = live(issues, [id]);
  if (!issue) return null;
  if (position !== "end" && Object.values(position).includes(id)) return null; // Dropped on itself.
  const change = patchIssue(issue, { statusId, orderKey: keyAt(issues, statusId, position, id) }, now);
  if (!change) return null;
  const result: Command = { label: "", changes: [change] };
  const order = (state: Issues) => column(state, statusId).map((item) => item.id);
  const after = order(apply(issues, result));
  // Dropping a card back where it was should not add an undo step.
  if (order(issues).join() === after.join()) return null;
  const place = `${after.indexOf(id) + 1} of ${after.length}`;
  return { ...result, label: `Moved ${issueKey(issue)} to ${statusName(statusId)}, ${place}` };
}

export function deleteIssues(issues: Issues, ids: string[], now: number): Command | null {
  const list = live(issues, ids);
  return command(`Deleted ${describe(list)}`, list.map((issue) => patchIssue(issue, { deletedAt: now }, now)));
}
