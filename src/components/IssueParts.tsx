import { editIssues, toggleLabel } from "@/lib/commands";
import { issueKey, labelName, type Issue } from "@/lib/issues";
import { LabelIcon } from "./IssueIcons";
import { AssigneePicker, LabelPicker, PriorityPicker, StatusPicker } from "./PropertyPicker";
import { useBoard } from "./useBoard";
import { rowIds } from "./useIssueFocus";
import { selection, useSelected, useSelection } from "./useSelection";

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

export function IssueAssignee({ issue }: { issue: Issue }) {
  const run = useBoard((state) => state.run);
  return (
    <AssigneePicker
      label={`Assignee of ${issueKey(issue)}`}
      value={issue.assigneeId}
      onPick={(assigneeId) => run((issues) => editIssues(issues, [issue.id], { assigneeId }, Date.now()))}
    />
  );
}

/** The button that opens the label menu. The labels themselves are drawn by LabelChips. */
export function IssueLabels({ issue }: { issue: Issue }) {
  const run = useBoard((state) => state.run);
  return (
    <LabelPicker
      look="icon"
      label={`Labels of ${issueKey(issue)}`}
      values={[issue.labelIds]}
      onToggle={(id) => run((issues) => toggleLabel(issues, [issue.id], id, Date.now()))}
    />
  );
}

/** `compact` shows only the dots on small screens. The names are still read out. */
export function LabelChips({ issue, compact = false }: { issue: Issue; compact?: boolean }) {
  return (
    <ul aria-label="Labels" className="flex flex-wrap gap-1">
      {issue.labelIds.map((id) => (
        <li key={id} className={`flex items-center text-xs text-muted ${compact ? "lg:rounded-full lg:border lg:border-line lg:pr-2 lg:pl-1" : "rounded-full border border-line pr-2 pl-1"}`}>
          <LabelIcon label={id} />
          <span className={compact ? "max-lg:sr-only" : ""}>{labelName(id)}</span>
        </li>
      ))}
    </ul>
  );
}

/** With a mouse it appears on hover, or on every issue once one is selected. On touch it is always there. */
export function SelectBox({ issue }: { issue: Issue }) {
  const selected = useSelected(issue.id);
  const selecting = useSelection((state) => state.ids.size > 0);
  return (
    <label
      className={`relative z-10 grid size-9 shrink-0 cursor-pointer place-items-center md:size-7 ${
        selecting ? "" : "pointer-fine:not-group-hover:not-focus-within:opacity-0"
      }`}
    >
      <input
        type="checkbox"
        aria-label={`Select ${issueKey(issue)}`}
        checked={selected}
        onChange={(event) => {
          const { toggle, selectTo } = selection.getState();
          if ((event.nativeEvent as MouseEvent).shiftKey) selectTo(issue.id, rowIds());
          else toggle(issue.id);
        }}
        className="size-4 cursor-pointer accent-accent"
      />
    </label>
  );
}

/**
 * The title is the button that opens the issue, and the target for J and K. Its ::after
 * covers the whole row or card, so a click anywhere works without nesting buttons.
 * Ctrl+click selects it instead, and Shift+click selects a range.
 */
export function OpenIssue({ issue, onOpen, className }: { issue: Issue; onOpen: (id: string) => void; className: string }) {
  return (
    <button
      type="button"
      data-open
      dir="auto"
      // Stops Shift+click from highlighting text.
      onMouseDown={(event) => event.shiftKey && event.preventDefault()}
      onClick={(event) => {
        const { toggle, selectTo } = selection.getState();
        if (event.shiftKey) selectTo(issue.id, rowIds());
        else if (event.ctrlKey || event.metaKey) toggle(issue.id);
        else return onOpen(issue.id);
        event.currentTarget.focus();
      }}
      className={`text-start outline-none after:absolute after:inset-0 ${className}`}
    >
      {issue.title}
    </button>
  );
}
