import { generateKeyBetween } from "fractional-indexing";
import { STATUSES, type Issue, type Issues, type StatusId } from "./issues";

/** Where to drop an issue, described by a neighbour the user can see. */
export type Position = { before: string } | { after: string } | "end";

/** One column in display order. Uses plain text comparison because order keys rely on it. */
export function column(issues: Issues, statusId: StatusId): Issue[] {
  return Object.values(issues)
    .filter((issue) => issue.statusId === statusId && issue.deletedAt === null)
    .sort((a, b) => {
      if (a.orderKey !== b.orderKey) return a.orderKey < b.orderKey ? -1 : 1;
      return a.id < b.id ? -1 : 1;
    });
}

/** Every issue in display order, column by column. */
export const inOrder = (issues: Issues): Issue[] => STATUSES.flatMap((status) => column(issues, status.id));

/**
 * Makes a key for one issue at `position`, so a move writes one record, not the whole column.
 * It reads the full column, so issues hidden by a filter keep their order.
 */
export function keyAt(issues: Issues, statusId: StatusId, position: Position, movingId?: string): string {
  const others = column(issues, statusId).filter((issue) => issue.id !== movingId);
  let index = others.length;
  if (position !== "end") {
    const neighbour = "before" in position ? position.before : position.after;
    const found = others.findIndex((issue) => issue.id === neighbour);
    // The neighbour may have just been moved or deleted in another tab: use the end.
    if (found !== -1) index = "before" in position ? found : found + 1;
  }
  const previous = others[index - 1]?.orderKey ?? null;
  // Two tabs can create the same key, and nothing fits between equal keys, so skip past them.
  const next = others.slice(index).find((issue) => previous === null || issue.orderKey > previous);
  return generateKeyBetween(previous, next?.orderKey ?? null);
}

export type Direction = "up" | "down" | "left" | "right";

/** Where a keyboard move should land. Uses the same positions as a drop, so both behave alike. */
export function stepFrom(
  visible: Issues,
  id: string,
  direction: Direction,
): { statusId: StatusId; position: Position } | null {
  const issue = visible[id];
  if (!issue || issue.deletedAt !== null) return null;
  const cards = column(visible, issue.statusId);
  const index = cards.findIndex((card) => card.id === id);
  if (direction === "up" || direction === "down") {
    const neighbour = cards[index + (direction === "up" ? -1 : 1)];
    if (!neighbour) return null;
    return {
      statusId: issue.statusId,
      position: direction === "up" ? { before: neighbour.id } : { after: neighbour.id },
    };
  }
  const status = STATUSES[STATUSES.findIndex((item) => item.id === issue.statusId) + (direction === "left" ? -1 : 1)];
  if (!status) return null;
  // Keep the same height where possible.
  const target = column(visible, status.id);
  const neighbour = target[index];
  const last = target.at(-1);
  return {
    statusId: status.id,
    position: neighbour ? { before: neighbour.id } : last ? { after: last.id } : "end",
  };
}
