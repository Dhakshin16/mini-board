import { issueKey, STATUSES, type Issues } from "@/lib/issues";
import { column } from "@/lib/order";
import { PriorityIcon, StatusIcon } from "./IssueIcons";
import { StatusSelect } from "./StatusSelect";

export function IssueList({ issues }: { issues: Issues }) {
  return (
    <div className="h-full overflow-y-auto">
      {STATUSES.map((status) => {
        const group = column(issues, status.id);
        if (group.length === 0) return null;
        return (
          <section key={status.id} aria-labelledby={`group-${status.id}`}>
            <h2
              id={`group-${status.id}`}
              className="sticky top-0 flex h-row items-center gap-2 border-b border-line bg-app px-4 font-medium"
            >
              <StatusIcon status={status.id} />
              {status.name}
              <span className="font-normal text-muted tabular-nums">{group.length}</span>
            </h2>
            <ul>
              {group.map((issue) => (
                <li
                  key={issue.id}
                  className="flex h-touch items-center gap-2 border-b border-line px-4 hover:bg-hover md:h-row"
                >
                  <PriorityIcon priority={issue.priority} />
                  <span className="hidden w-14 shrink-0 text-muted tabular-nums md:block">{issueKey(issue)}</span>
                  <StatusSelect issue={issue} />
                  <span dir="auto" className="truncate">
                    {issue.title}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
