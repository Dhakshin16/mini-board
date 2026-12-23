import { Redo2, Undo2 } from "lucide-react";
import { useBoard } from "./useBoard";

const button =
  "grid size-10 place-items-center rounded-md text-muted hover:bg-hover hover:text-text aria-disabled:opacity-40 md:size-8";

export function HistoryControls() {
  const undoLabel = useBoard((state) => state.undoStack.at(-1)?.label);
  const redoLabel = useBoard((state) => state.redoStack.at(-1)?.label);
  const undo = useBoard((state) => state.undo);
  const redo = useBoard((state) => state.redo);
  // aria-disabled, not disabled: a disabled button would drop keyboard focus after the last undo.
  return (
    <div className="flex">
      <button type="button" aria-label="Undo" title={undoLabel && `Undo: ${undoLabel}`} aria-disabled={!undoLabel} onClick={undo} className={button}>
        <Undo2 aria-hidden size={16} />
      </button>
      <button type="button" aria-label="Redo" title={redoLabel && `Redo: ${redoLabel}`} aria-disabled={!redoLabel} onClick={redo} className={button}>
        <Redo2 aria-hidden size={16} />
      </button>
    </div>
  );
}

/** Always visible when a save fails. Otherwise it only speaks to screen readers. */
export function SaveStatus() {
  const failed = useBoard((state) => state.saving === "failed");
  const notice = useBoard((state) => state.notice);
  const retry = useBoard((state) => state.retry);
  return (
    <>
      <p role="status" className="sr-only">
        {notice}
      </p>
      {failed && (
        <div role="alert" className="flex items-center gap-3 border-b border-line px-4 py-2 text-warn">
          <p>Not saved. Your changes are only in this tab.</p>
          <button type="button" onClick={() => void retry()} className="h-8 rounded-md border border-line px-3 text-text hover:bg-hover">
            Retry
          </button>
        </div>
      )}
    </>
  );
}
