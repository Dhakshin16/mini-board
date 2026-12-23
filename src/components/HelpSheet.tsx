import { X } from "lucide-react";
import { GROUPS, type Action } from "./actions";
import { Keys } from "./Keys";
import { Modal } from "./Modal";

export function HelpSheet({ actions, onClose }: { actions: Action[]; onClose: () => void }) {
  return (
    <Modal label="Keyboard shortcuts" onClose={onClose} className="m-auto max-h-[80dvh] w-[min(640px,calc(100vw-32px))]">
      <div className="sticky top-0 flex items-center justify-between border-b border-line bg-raised px-4 py-1">
        <h2 className="font-semibold">Keyboard shortcuts</h2>
        <button
          type="button"
          aria-label="Close"
          onClick={(event) => event.currentTarget.closest("dialog")!.close()}
          className="-mr-2 grid size-touch place-items-center rounded-md text-muted hover:bg-hover md:size-9"
        >
          <X aria-hidden size={16} />
        </button>
      </div>
      <div className="p-4 md:columns-2 md:gap-8">
        {GROUPS.map((group) => (
          <section key={group} className="mb-5 break-inside-avoid">
            <h3 className="mb-1 text-xs text-muted">{group}</h3>
            <dl>
              {actions
                .filter((action) => action.group === group && action.keys)
                .map((action) => (
                  <div key={action.id} className="flex min-h-8 items-center justify-between gap-4">
                    <dt>{action.title}</dt>
                    <dd className="flex gap-2">
                      {action.keys!.map((shortcut) => (
                        <Keys key={shortcut} shortcut={shortcut} />
                      ))}
                    </dd>
                  </div>
                ))}
            </dl>
          </section>
        ))}
      </div>
    </Modal>
  );
}
