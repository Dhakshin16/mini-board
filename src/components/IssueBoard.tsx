import { memo, type PointerEvent } from "react";
import { issueKey, STATUSES, type Issue } from "@/lib/issues";
import { column } from "@/lib/order";
import { StatusIcon } from "./IssueIcons";
import { AddButton, type ViewProps } from "./IssueList";
import { IssueAssignee, IssueLabels, IssuePriority, IssueStatus, LabelChips, OpenIssue, SelectBox } from "./IssueParts";
import { useCardDrag } from "./useCardDrag";
import { useSelected } from "./useSelection";

export function IssueBoard({ issues, onOpen, onCreate }: ViewProps) {
  const { drag, board, ghost, onPointerDown } = useCardDrag();
  const dragged = drag && issues[drag.id];
  return (
    // Focusable so keyboard users can scroll the columns sideways.
    <div
      ref={board}
      role="region"
      aria-label="Board"
      tabIndex={0}
      className={`flex h-full scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain p-4 -outline-offset-2 ${
        drag ? "cursor-grabbing select-none" : "snap-x snap-mandatory md:snap-none"
      }`}
    >
      {STATUSES.map((status) => {
        const cards = column(issues, status.id);
        const target = drag?.target?.statusId === status.id ? drag.target : null;
        return (
          <section
            key={status.id}
            data-group
            data-status={status.id}
            aria-labelledby={`column-${status.id}`}
            className={`flex w-column max-w-[calc(100vw-48px)] shrink-0 snap-start flex-col rounded-lg ${target ? "bg-hover" : "bg-app"}`}
          >
            <div className="flex h-10 shrink-0 items-center pr-2 pl-3">
              <h2 id={`column-${status.id}`} className="flex items-center gap-2 font-medium">
                <StatusIcon status={status.id} />
                {status.name}
                <span className="font-normal text-muted tabular-nums">{cards.length}</span>
              </h2>
              <AddButton status={status} onCreate={onCreate} />
            </div>
            <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2 pt-0.5 pb-24 md:pb-2">
              {cards.length === 0 && !target && <li className="px-1 py-2 text-muted">No issues</li>}
              {cards.map((issue) => (
                <Card
                  key={issue.id}
                  issue={issue}
                  dropAbove={target?.beforeId === issue.id}
                  dragging={drag?.id === issue.id}
                  onOpen={onOpen}
                  onPointerDown={onPointerDown}
                />
              ))}
              {target && target.beforeId === null && <li aria-hidden className="h-0.5 rounded-full bg-accent" />}
            </ul>
          </section>
        );
      })}
      {dragged && (
        <div
          ref={ghost}
          aria-hidden
          style={{ width: drag.width, transform: drag.start }}
          className="pointer-events-none fixed top-0 left-0 z-50 rounded-md border border-accent bg-raised p-3 shadow-lg"
        >
          <p className="text-xs text-muted tabular-nums">{issueKey(dragged)}</p>
          <p dir="auto" className="mt-1 line-clamp-3 wrap-anywhere">
            {dragged.title}
          </p>
        </div>
      )}
    </div>
  );
}

interface CardProps {
  issue: Issue;
  /** Shows the line that says where the dragged card will land. */
  dropAbove: boolean;
  dragging: boolean;
  onOpen: ViewProps["onOpen"];
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
}

/** Memoised, so a drag redraws only the cards it touches and stays smooth with 1,000 issues. */
const Card = memo(function Card({ issue, dropAbove, dragging, onOpen, onPointerDown }: CardProps) {
  const selected = useSelected(issue.id);
  return (
    <li
      data-issue={issue.id}
      data-selected={selected || undefined}
      data-drop={dropAbove || undefined}
      onPointerDown={onPointerDown}
      className={`group relative rounded-md border border-line bg-raised p-3 select-none [-webkit-touch-callout:none] before:absolute before:inset-x-0 before:-top-[6px] before:hidden before:h-0.5 before:rounded-full before:bg-accent hover:border-muted data-selected:border-accent data-selected:bg-[color-mix(in_srgb,var(--accent)_12%,var(--raised))] has-[[data-open]:focus-visible]:outline-2 has-[[data-open]:focus-visible]:outline-accent data-drop:before:block ${
        dragging ? "opacity-40" : ""
      }`}
    >
      <div className="-mt-2 -mr-2 flex items-center text-xs text-muted tabular-nums">
        <span className="mr-auto">{issueKey(issue)}</span>
        <SelectBox issue={issue} />
        <IssueLabels issue={issue} />
        <IssueAssignee issue={issue} />
        <IssuePriority issue={issue} />
        <IssueStatus issue={issue} />
      </div>
      <OpenIssue issue={issue} onOpen={onOpen} className="block min-h-6 w-full wrap-anywhere" />
      {issue.labelIds.length > 0 && (
        <div className="mt-2">
          <LabelChips issue={issue} />
        </div>
      )}
    </li>
  );
});
