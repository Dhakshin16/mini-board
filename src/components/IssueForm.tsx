"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createIssue, deleteIssues, editIssues, same } from "@/lib/commands";
import { readDraft, writeDraft, type Draft } from "@/lib/draft";
import { issueKey, issueSchema, withLabel, type Issue, type StatusId } from "@/lib/issues";
import { AssigneePicker, LabelPicker, PriorityPicker, StatusPicker } from "./PropertyPicker";
import { useBoard } from "./useBoard";

interface Props {
  /** The issue to edit, as it was when the form opened. Leave out to create one. */
  issue?: Issue;
  /** Starting status for a new issue. */
  statusId?: StatusId;
  /** `createdId` is set when a new issue was made. */
  onClose: (createdId?: string) => void;
}

const field = "w-full rounded-md border border-field bg-panel px-3 py-2 text-base placeholder:text-muted max-md:text-input";

/** Closing never loses work: unsaved changes are kept as a draft and come back next time. */
export function IssueForm({ issue, statusId, onClose }: Props) {
  const run = useBoard((state) => state.run);
  const live = useBoard((state) => (issue ? state.issues[issue.id] : undefined));
  // Another tab deleted it while this form was open. Saving then makes a copy, so the text is not lost.
  const gone = issue !== undefined && (!live || live.deletedAt !== null);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const createdId = useRef<string>(undefined);
  const id = useId();
  const draftId = issue?.id ?? "new";

  // Fixed when the form opens, so a change from another tab is not mistaken for ours.
  const [base] = useState<Required<Draft>>(() => ({
    title: issue?.title ?? "",
    description: issue?.description ?? "",
    statusId: issue?.statusId ?? statusId ?? "backlog",
    priority: issue?.priority ?? "none",
    assigneeId: issue?.assigneeId ?? "none",
    labelIds: issue?.labelIds ?? [],
  }));
  const [changes, setChanges] = useState<Draft>(() => {
    const draft = readDraft(draftId);
    // "New issue in Done" was asked for just now, so it beats the status in an old draft.
    if (statusId) delete draft.statusId;
    return draft;
  });
  const [error, setError] = useState("");
  const values = { ...base, ...changes };
  const changed = Object.keys(changes).length > 0;

  useEffect(() => {
    dialog.current!.showModal();
    titleInput.current!.focus();
  }, []);

  function update(next: Draft) {
    setChanges(next);
    writeDraft(draftId, next);
  }

  function change(edit: Draft) {
    const next = { ...changes, ...edit };
    for (const key of Object.keys(next) as (keyof Draft)[]) if (same(next[key], base[key])) delete next[key];
    update(next);
    if (edit.title !== undefined) setError("");
  }

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const title = issueSchema.shape.title.safeParse(values.title);
    if (!title.success) {
      setError(title.error.issues[0].message);
      titleInput.current!.focus();
      return;
    }
    if (issue && !gone) run((issues) => editIssues(issues, [issue.id], changes, Date.now()));
    else {
      const newId = crypto.randomUUID();
      createdId.current = newId;
      run((issues) => createIssue(issues, values, newId, Date.now()));
    }
    update({});
    dialog.current!.close();
  }

  const heading = issue ? `Edit ${issueKey(issue)}` : "New issue";
  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-heading`}
      onClose={() => onClose(createdId.current)}
      onClick={(event) => event.target === event.currentTarget && dialog.current!.close()}
      className="m-auto w-[min(600px,calc(100vw-32px))] rounded-lg border border-line bg-raised text-text shadow-lg md:mt-[12vh]"
    >
      <form
        onSubmit={submit}
        onKeyDown={(event) => event.key === "Enter" && (event.ctrlKey || event.metaKey) && submit(event)}
        className="space-y-4 p-4"
      >
        <div className="flex items-center justify-between">
          <h2 id={`${id}-heading`} className="font-semibold">
            {heading}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => dialog.current!.close()}
            className="-m-2 grid size-touch place-items-center rounded-md text-muted hover:bg-hover md:size-9"
          >
            <X aria-hidden size={16} />
          </button>
        </div>

        {gone && (
          <p role="alert" className="rounded-md border border-warn px-3 py-2 text-warn">
            This issue was deleted in another tab. You can still save your text as a new issue.
          </p>
        )}

        <div>
          <label htmlFor={`${id}-title`} className="mb-1 block text-muted">
            Title
          </label>
          <input
            ref={titleInput}
            id={`${id}-title`}
            dir="auto"
            autoComplete="off"
            value={values.title}
            onChange={(event) => change({ title: event.target.value })}
            aria-invalid={error !== ""}
            aria-describedby={error ? `${id}-error` : undefined}
            className={`${field} aria-invalid:border-warn`}
          />
          {error && (
            <p id={`${id}-error`} className="mt-1 text-warn">
              {error}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={`${id}-description`} className="mb-1 block text-muted">
            Description (optional)
          </label>
          <textarea
            id={`${id}-description`}
            dir="auto"
            rows={4}
            value={values.description}
            onChange={(event) => change({ description: event.target.value })}
            className={`${field} block resize-y`}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <StatusPicker showName label="Status" value={values.statusId} onPick={(picked) => change({ statusId: picked })} />
          <PriorityPicker showName label="Priority" value={values.priority} onPick={(picked) => change({ priority: picked })} />
          <AssigneePicker showName label="Assignee" value={values.assigneeId} onPick={(picked) => change({ assigneeId: picked })} />
          <LabelPicker
            look="field"
            label="Labels"
            values={[values.labelIds]}
            onToggle={(picked) => change({ labelIds: withLabel(values.labelIds, picked, !values.labelIds.includes(picked)) })}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
          {issue && !gone && (
            <button
              type="button"
              onClick={() => {
                writeDraft(draftId, {});
                run((issues) => deleteIssues(issues, [issue.id], Date.now()));
                dialog.current!.close();
              }}
              className="h-touch rounded-md px-3 text-warn hover:bg-hover md:h-8"
            >
              Delete
            </button>
          )}
          {changed && (
            <button
              type="button"
              onClick={() => {
                update({});
                setError("");
                titleInput.current!.focus();
              }}
              className="h-touch rounded-md px-3 text-muted hover:bg-hover hover:text-text md:h-8"
            >
              Discard draft
            </button>
          )}
          <button
            type="submit"
            className="ml-auto h-touch rounded-md bg-accent px-4 font-medium text-on-accent hover:opacity-90 md:h-8"
          >
            {!issue ? "Create issue" : gone ? "Save as new issue" : "Save changes"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
