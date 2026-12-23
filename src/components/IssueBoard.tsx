import { issueKey, STATUSES } from "@/lib/issues";
import { column } from "@/lib/order";
import { StatusIcon } from "./IssueIcons";
import { AddButton, type ViewProps } from "./IssueList";
import { IssuePriority, IssueStatus, OpenIssue } from "./IssueParts";

export function IssueBoard({ issues, onOpen, onCreate }: ViewProps) {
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
            data-group
            aria-labelledby={`column-${status.id}`}
            className="flex w-column max-w-[calc(100vw-48px)] shrink-0 snap-start flex-col rounded-lg bg-app"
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
              {cards.length === 0 && <li className="px-1 py-2 text-muted">No issues</li>}
              {cards.map((issue) => (
                <li
                  key={issue.id}
                  data-issue={issue.id}
                  className="relative rounded-md border border-line bg-raised p-3 hover:border-muted has-[[data-open]:focus-visible]:outline-2 has-[[data-open]:focus-visible]:outline-accent"
                >
                  <div className="-mt-2 -mr-2 flex items-center text-xs text-muted tabular-nums">
                    <span className="mr-auto">{issueKey(issue)}</span>
                    <IssuePriority issue={issue} />
                    <IssueStatus issue={issue} />
                  </div>
                  <OpenIssue issue={issue} onOpen={onOpen} className="block w-full wrap-anywhere" />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
