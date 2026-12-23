import { issueKey, STATUSES, type Issue, type StatusId } from "@/lib/issues";
import { setStatus } from "@/lib/commands";
import { StatusIcon } from "./IssueIcons";
import { useBoard } from "./useBoard";

/** The status icon, with a native select on top of it. Block 4 replaces this with a picker. */
export function StatusSelect({ issue }: { issue: Issue }) {
  const run = useBoard((state) => state.run);
  return (
    <span className="relative grid size-8 shrink-0 place-items-center rounded-sm hover:bg-hover focus-within:outline-2 focus-within:outline-accent">
      <StatusIcon status={issue.statusId} />
      <select
        aria-label={`Status of ${issueKey(issue)}`}
        value={issue.statusId}
        onChange={(event) => {
          const statusId = event.target.value as StatusId;
          run((issues) => setStatus(issues, [issue.id], statusId, Date.now()));
        }}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {STATUSES.map((status) => (
          <option key={status.id} value={status.id} className="bg-raised text-text">
            {status.name}
          </option>
        ))}
      </select>
    </span>
  );
}
