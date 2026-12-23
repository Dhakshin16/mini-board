import { issueKey, STATUSES, type Issues } from "@/lib/issues";
import { column } from "@/lib/order";
import { PriorityIcon, StatusIcon } from "./IssueIcons";
import { StatusSelect } from "./StatusSelect";

export function IssueBoard({ issues }: { issues: Issues }) {
  return (
    // Focusable so keyboard users can scroll the columns sideways.
    <div
      role="region"
      aria-label="Board"
      tabIndex={0}
      className="flex h-full snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto p-4 -outline-offset-2 md:snap-none"
    >
      {STATUSES.map((status) => {
        const cards = column(issues, status.id);
        return (
          <section
            key={status.id}
            aria-labelledby={`column-${status.id}`}
            className="flex w-column max-w-[calc(100vw-48px)] shrink-0 snap-start flex-col rounded-lg bg-app"
          >
            <h2 id={`column-${status.id}`} className="flex h-10 shrink-0 items-center gap-2 px-3 font-medium">
              <StatusIcon status={status.id} />
              {status.name}
              <span className="font-normal text-muted tabular-nums">{cards.length}</span>
            </h2>
            <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2 pb-2">
              {cards.length === 0 && <li className="px-1 py-2 text-muted">No issues</li>}
              {cards.map((issue) => (
                <li key={issue.id} className="rounded-md border border-line bg-raised p-3">
                  <div className="flex items-center justify-between text-xs text-muted tabular-nums">
                    {issueKey(issue)}
                    <span className="-my-2 -mr-2 flex items-center">
                      <PriorityIcon priority={issue.priority} />
                      <StatusSelect issue={issue} />
                    </span>
                  </div>
                  <p dir="auto" className="mt-1 wrap-anywhere">
                    {issue.title}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
