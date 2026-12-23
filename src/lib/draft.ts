import { z } from "zod";
import { assigneeSchema, issueSchema, labelsSchema } from "./issues";

// Titles are not limited here: an unfinished draft may be empty or too long.
const draftSchema = z
  .object({
    title: z.string(),
    description: z.string(),
    statusId: issueSchema.shape.statusId,
    priority: issueSchema.shape.priority,
    assigneeId: assigneeSchema,
    labelIds: labelsSchema,
  })
  .partial();

/** Only the fields the user has changed and not saved yet. */
export type Draft = z.infer<typeof draftSchema>;

const storageKey = (id: string) => `mini-board:draft:${id}`;

// Storage can be blocked or full. A draft is a convenience, so failures are ignored.

export function readDraft(id: string): Draft {
  try {
    return draftSchema.parse(JSON.parse(localStorage.getItem(storageKey(id)) ?? "{}"));
  } catch {
    return {};
  }
}

export function writeDraft(id: string, draft: Draft) {
  try {
    if (Object.keys(draft).length === 0) localStorage.removeItem(storageKey(id));
    else localStorage.setItem(storageKey(id), JSON.stringify(draft));
  } catch {}
}
