import Link from "next/link";
import { VIEWS, viewHref, type View } from "@/lib/issues";
import { MobileNav } from "./MobileNav";

const LABELS: Record<View, string> = { list: "List", board: "Board" };

export function ViewHeader({ view, count }: { view: View; count: number }) {
  return (
    <header className="flex h-13 shrink-0 items-center gap-2 border-b border-line px-2 md:px-4">
      <MobileNav />
      <h1 className="text-base font-semibold">All issues</h1>
      <span className="text-muted tabular-nums">
        {count}
        <span className="sr-only"> issues</span>
      </span>
      <nav aria-label="Layout" className="ml-auto flex rounded-md border border-line p-0.5">
        {VIEWS.map((option) => (
          <Link
            key={option}
            href={viewHref(option)}
            aria-current={option === view ? "page" : undefined}
            className="flex h-10 items-center rounded-sm px-3 text-muted hover:text-text aria-[current=page]:bg-hover aria-[current=page]:text-text md:h-7"
          >
            {LABELS[option]}
          </Link>
        ))}
      </nav>
    </header>
  );
}
