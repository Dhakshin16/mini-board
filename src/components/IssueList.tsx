import { Plus } from "lucide-react";
import { memo } from "react";
import { issueKey, STATUSES, type Issue, type Issues, type StatusId } from "@/lib/issues";
import { column } from "@/lib/order";
import { StatusIcon } from "./IssueIcons";
import { IssueAssignee, IssueLabels, IssuePriority, IssueStatus, LabelChips, OpenIssue, SelectBox } from "./IssueParts";
import { useSelected } from "./useSelection";

export interface ViewProps {
  issues: Issues;
  onOpen: (id: string) => void;
  onCreate: (statusId?: StatusId) => void;
}

export function IssueList({ issues, onOpen, onCreate }: ViewProps) {
  const groups = STATUSES.map((status) => ({ status, items: column(issues, status.id) })).filter(
    (group) => group.items.length > 0,
  );
  if (groups.length === 0) return <Empty onCreate={onCreate} />;
  return (
    <div className="h-full scroll-pt-row overflow-y-auto overscroll-contain pb-24 md:pb-0">
      {groups.map(({ status, items }) => (
        <section key={status.id} data-group aria-labelledby={`group-${status.id}`}>
          <div className="sticky top-0 z-20 flex h-row items-center border-b border-line bg-app pr-2 pl-4">
            <h2 id={`group-${status.id}`} className="flex items-center gap-2 font-medium">
              <StatusIcon status={status.id} />
              {status.name}
              <span className="font-normal text-muted tabular-nums">{items.length}</span>
            </h2>
            <AddButton status={status} onCreate={onCreate} />
          </div>
          <ul>
            {items.map((issue) => (
              <Row key={issue.id} issue={issue} onOpen={onOpen} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

const Row = memo(function Row({ issue, onOpen }: { issue: Issue; onOpen: ViewProps["onOpen"] }) {
  const selected = useSelected(issue.id);
  return (
    <li
      data-issue={issue.id}
      data-selected={selected || undefined}
      className="group relative flex h-touch items-center gap-1 border-b border-line pr-2 pl-2 hover:bg-hover data-selected:bg-accent/12 has-[[data-open]:focus-visible]:outline-2 has-[[data-open]:focus-visible]:-outline-offset-2 has-[[data-open]:focus-visible]:outline-accent md:h-row"
    >
      <SelectBox issue={issue} />
      <IssuePriority issue={issue} />
      <span className="hidden w-14 shrink-0 text-muted tabular-nums md:block">{issueKey(issue)}</span>
      <IssueStatus issue={issue} />
      <OpenIssue issue={issue} onOpen={onOpen} className="ml-1 min-w-0 flex-1 truncate" />
      {issue.labelIds.length > 0 && (
        <div className="shrink-0">
          <LabelChips compact issue={issue} />
        </div>
      )}
      <IssueLabels issue={issue} />
      <IssueAssignee issue={issue} />
    </li>
  );
});

export function AddButton({ status, onCreate }: { status: (typeof STATUSES)[number]; onCreate: ViewProps["onCreate"] }) {
  return (
    <button
      type="button"
      aria-label={`New issue in ${status.name}`}
      onClick={() => onCreate(status.id)}
      className="relative ml-auto grid size-9 place-items-center rounded-sm text-muted hover:bg-hover hover:text-text md:size-7 max-md:before:absolute max-md:before:-inset-1"
    >
      <Plus aria-hidden size={16} />
    </button>
  );
}

function Empty({ onCreate }: { onCreate: ViewProps["onCreate"] }) {
  return (
    <div className="grid h-full place-content-center justify-items-center gap-3 px-4 text-center">
      <p className="text-base font-medium">No issues yet</p>
      <button type="button" onClick={() => onCreate()} className="h-touch rounded-md border border-line px-4 hover:bg-hover md:h-8">
        Create the first issue
      </button>
    </div>
  );
}
