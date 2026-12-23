import { STATUSES, type View } from "@/lib/issues";

const WIDTHS = [60, 45, 70, 50, 35];

/** Same shape as the real view, so nothing jumps. Appears only if loading takes over 150ms. */
export function Skeleton({ view }: { view: View }) {
  return (
    <div role="status" className="skeleton h-full overflow-hidden">
      <span className="sr-only">Loading issues</span>
      {view === "list" ? (
        WIDTHS.map((width) => (
          <div key={width} aria-hidden className="flex h-touch items-center border-b border-line px-4 md:h-row">
            <div className="h-3 rounded-sm bg-hover" style={{ width: `${width}%` }} />
          </div>
        ))
      ) : (
        <div aria-hidden className="flex h-full gap-3 p-4">
          {STATUSES.map((status) => (
            <div key={status.id} className="w-column max-w-[calc(100vw-48px)] shrink-0 rounded-lg bg-app p-2 pt-10">
              <div className="h-18 rounded-md bg-hover" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
