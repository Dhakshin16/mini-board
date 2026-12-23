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

export const statusName = (id: StatusId) => STATUSES.find((status) => status.id === id)!.name;

export const issueSchema = z.object({
  id: z.string().min(1),
  number: z.number().int().positive(),
  title: z.string().trim().min(1, "Add a title").max(200, "Keep the title under 200 characters"),
  description: z.string(),
  statusId: z.enum(["backlog", "todo", "progress", "done", "cancelled"]),
  priority: z.enum(["none", "low", "medium", "high", "urgent"]),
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
