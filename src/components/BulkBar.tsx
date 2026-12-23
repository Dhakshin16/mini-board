"use client";

import { Trash2, X } from "lucide-react";
import { deleteIssues, editIssues, toggleLabel, type IssueEdit } from "@/lib/commands";
import type { Issue } from "@/lib/issues";
import { barButton, BulkPicker, LabelPicker } from "./PropertyPicker";
import { useBoard } from "./useBoard";
import { focusIssue } from "./useIssueFocus";
import { selection } from "./useSelection";

/** Changes every selected issue at once, as one undo step. Takes its own space, so it never covers an issue. */
export function BulkBar({ issues }: { issues: Issue[] }) {
  const run = useBoard((state) => state.run);
  const ids = issues.map((issue) => issue.id);
  const edit = (change: IssueEdit) => run((all) => editIssues(all, ids, change, Date.now()));
  return (
    <>
      {/* Always present, so screen readers hear the number change. */}
      <p role="status" className="sr-only">
        {issues.length > 0 && `${issues.length} selected`}
      </p>
      {issues.length > 0 && (
        <div
          data-bulk
          role="group"
          aria-label="Selected issues"
          className="flex h-14 shrink-0 items-center border-t md:gap-1 md:px-4 border-line px-2 md:h-12"
        >
          <span aria-hidden className="px-1.5 font-medium whitespace-nowrap tabular-nums">
            {issues.length}
            <span className="max-md:hidden"> selected</span>
          </span>
          <BulkPicker property="status" values={issues.map((issue) => issue.statusId)} onPick={(statusId) => edit({ statusId })} />
          <BulkPicker property="priority" values={issues.map((issue) => issue.priority)} onPick={(priority) => edit({ priority })} />
          <BulkPicker property="assignee" values={issues.map((issue) => issue.assigneeId)} onPick={(assigneeId) => edit({ assigneeId })} />
          <LabelPicker
            look="bar"
            label="Labels of selected issues"
            values={issues.map((issue) => issue.labelIds)}
            onToggle={(id) => run((all) => toggleLabel(all, ids, id, Date.now()))}
          />
          <button
            type="button"
            onClick={() => run((all) => deleteIssues(all, ids, Date.now()))}
            className={`${barButton} text-warn`}
          >
            <Trash2 aria-hidden size={16} className="md:hidden" />
            <span className="max-md:sr-only">Delete</span>
          </button>
          <button
            type="button"
            aria-label="Clear selection"
            title="Clear selection (Esc)"
            onClick={() => {
              selection.getState().clear();
              // This button is about to disappear, so give focus back to the issues.
              focusIssue(ids[0]);
            }}
            className="ml-auto grid size-touch place-items-center rounded-md text-muted hover:bg-hover hover:text-text md:size-8"
          >
            <X aria-hidden size={16} />
          </button>
        </div>
      )}
    </>
  );
}
