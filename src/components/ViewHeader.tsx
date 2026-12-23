import { Plus } from "lucide-react";
import Link from "next/link";
import { filterToSearch, isFiltered, type Filter } from "@/lib/filter";
import { VIEWS, viewHref, type View } from "@/lib/issues";
import { HistoryControls, SaveStatus } from "./HistoryControls";
import { MobileNav } from "./MobileNav";
import { useBoard } from "./useBoard";

const LABELS: Record<View, string> = { list: "List", board: "Board" };

export function ViewHeader({ view, filter, shown, onCreate }: { view: View; filter: Filter; shown: number; onCreate: () => void }) {
  const count = useBoard((state) => Object.values(state.issues).filter((issue) => issue.deletedAt === null).length);
  return (
    <>
      <header className="flex h-13 shrink-0 items-center gap-2 border-b border-line px-2 md:px-4">
        <MobileNav />
        <h1 className="text-base font-semibold">All issues</h1>
        <span className="text-muted tabular-nums">
          {isFiltered(filter) ? `${shown} of ${count}` : count}
          <span className="sr-only"> issues</span>
        </span>
        <div className="ml-auto flex items-center gap-2">
          <HistoryControls />
          {/* On phones this floats at the bottom right, within reach of the thumb. */}
          <button
            type="button"
            aria-keyshortcuts="c"
            onClick={() => onCreate()}
            className="flex items-center justify-center gap-1.5 bg-accent font-medium text-on-accent hover:opacity-90 max-md:fixed max-md:right-4 max-md:bottom-6 max-md:z-30 max-md:size-14 max-md:rounded-full max-md:shadow-lg md:h-8 md:rounded-md md:px-3"
          >
            <Plus aria-hidden size={16} />
            <span className="max-md:sr-only">New issue</span>
          </button>
        </div>
        <nav aria-label="Layout" className="flex rounded-md border border-line p-0.5">
          {VIEWS.map((option) => (
            <Link
              key={option}
              href={viewHref(option) + filterToSearch(filter)}
              aria-current={option === view ? "page" : undefined}
              className="flex h-10 items-center rounded-sm px-3 text-muted hover:text-text aria-[current=page]:bg-hover aria-[current=page]:text-text md:h-7"
            >
              {LABELS[option]}
            </Link>
          ))}
        </nav>
      </header>
      <SaveStatus />
    </>
  );
}
