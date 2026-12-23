import { editIssues } from "@/lib/commands";
import { issueKey, type Issue } from "@/lib/issues";
import { PriorityPicker, StatusPicker } from "./PropertyPicker";
import { useBoard } from "./useBoard";

// Shared by list rows and board cards, so each behaviour is written once.

export function IssueStatus({ issue }: { issue: Issue }) {
  const run = useBoard((state) => state.run);
  return (
    <StatusPicker
      label={`Status of ${issueKey(issue)}`}
      value={issue.statusId}
      onPick={(statusId) => run((issues) => editIssues(issues, [issue.id], { statusId }, Date.now()))}
    />
  );
}

export function IssuePriority({ issue }: { issue: Issue }) {
  const run = useBoard((state) => state.run);
  return (
    <PriorityPicker
      label={`Priority of ${issueKey(issue)}`}
      value={issue.priority}
      onPick={(priority) => run((issues) => editIssues(issues, [issue.id], { priority }, Date.now()))}
    />
  );
}

/**
 * The title is the button that opens the issue, and the target for J and K. Its ::after
 * covers the whole row or card, so a click anywhere works without nesting buttons.
 */
export function OpenIssue({ issue, onOpen, className }: { issue: Issue; onOpen: (id: string) => void; className: string }) {
  return (
    <button
      type="button"
      data-open
      dir="auto"
      onClick={() => onOpen(issue.id)}
      className={`text-start outline-none after:absolute after:inset-0 ${className}`}
    >
      {issue.title}
    </button>
  );
}
