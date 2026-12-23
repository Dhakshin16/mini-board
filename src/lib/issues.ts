import { z } from "zod";

export const STATUSES = [
  { id: "backlog", name: "Backlog" },
  { id: "todo", name: "Todo" },
  { id: "progress", name: "In progress" },
  { id: "done", name: "Done" },
  { id: "cancelled", name: "Cancelled" },
] as const;

export type StatusId = (typeof STATUSES)[number]["id"];
export const PRIORITIES = [
  { id: "none", name: "No priority" },
  { id: "urgent", name: "Urgent" },
  { id: "high", name: "High" },
  { id: "medium", name: "Medium" },
  { id: "low", name: "Low" },
] as const;

/** Made-up people. A server version would load the team instead. */
export const PEOPLE = [
  { id: "none", name: "No assignee" },
  { id: "you", name: "You" },
  { id: "asha", name: "Asha Rao" },
  { id: "ben", name: "Ben Okafor" },
  { id: "mei", name: "Mei Lin" },
] as const;

export const LABELS = [
  { id: "bug", name: "Bug" },
  { id: "feature", name: "Feature" },
  { id: "improvement", name: "Improvement" },
  { id: "design", name: "Design" },
  { id: "docs", name: "Docs" },
] as const;

export type PersonId = (typeof PEOPLE)[number]["id"];
export type LabelId = (typeof LABELS)[number]["id"];

export const personName = (id: PersonId) => PEOPLE.find((person) => person.id === id)!.name;
/** "AR" for Asha Rao, "" for nobody. */
export const initials = (id: PersonId) =>
  id === "none" ? "" : personName(id).split(" ").map((word) => word[0]).join("");
export const labelName = (id: LabelId) => LABELS.find((label) => label.id === id)!.name;

/** Adds or removes one label. The result always follows the order of LABELS. */
export const withLabel = (current: readonly LabelId[], id: LabelId, on: boolean): LabelId[] =>
  LABELS.map((label) => label.id).filter((other) => (other === id ? on : current.includes(other)));

export const assigneeSchema = z.enum(["none", "you", "asha", "ben", "mei"]);
export const labelsSchema = z.array(z.enum(["bug", "feature", "improvement", "design", "docs"]));

export const statusName = (id: StatusId) => STATUSES.find((status) => status.id === id)!.name;

export const issueSchema = z.object({
  id: z.string().min(1),
  number: z.number().int().positive(),
  title: z.string().trim().min(1, "Add a title").max(200, "Keep the title under 200 characters"),
  description: z.string(),
  statusId: z.enum(["backlog", "todo", "progress", "done", "cancelled"]),
  priority: z.enum(["none", "low", "medium", "high", "urgent"]),
  // The defaults fill in issues that were saved before these fields existed.
  assigneeId: assigneeSchema.default("none"),
  labelIds: labelsSchema.default([]),
  /** Position inside its status column. Compared as plain text; see order.ts. */
  orderKey: z.string().min(1),
  createdAt: z.number(),
  updatedAt: z.number(),
  /** Deletes are soft, so they can be undone. */
  deletedAt: z.number().nullable(),
});

export type Issue = z.infer<typeof issueSchema>;
export type Priority = Issue["priority"];
/** All issues by id, including deleted ones. Never changed in place. */
export type Issues = Readonly<Record<string, Issue>>;

export const TEAM = { key: "PRA", name: "Practice" };
export const issueKey = (issue: Pick<Issue, "number">) => `${TEAM.key}-${issue.number}`;

export const VIEWS = ["list", "board"] as const;
export type View = (typeof VIEWS)[number];
export const isView = (value: string): value is View => (VIEWS as readonly string[]).includes(value);
export const viewHref = (view: View) => `/team/${TEAM.key}/${view}`;
