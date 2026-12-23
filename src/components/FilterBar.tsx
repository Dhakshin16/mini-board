"use client";

import { Command, Search } from "lucide-react";
import { useEffect, useRef } from "react";
import { isFiltered, NO_FILTER, type Filter } from "@/lib/filter";
import { FilterPicker } from "./PropertyPicker";
import { setFilter } from "./useFilter";
import { moveFocus } from "./useIssueFocus";

export function FilterBar({ filter, onOpenMenu }: { filter: Filter; onOpenMenu: () => void }) {
  const input = useRef<HTMLInputElement>(null);

  // The box keeps its own text, because the URL updates slightly later and would drop fast
  // typing. It follows the URL only when the change came from somewhere else.
  useEffect(() => {
    if (document.activeElement !== input.current) input.current!.value = filter.query;
  }, [filter.query]);
  useEffect(() => {
    const onBack = () => (input.current!.value = new URLSearchParams(window.location.search).get("q") ?? "");
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);

  const search = (query: string) => setFilter({ ...filter, query }, "replace");

  return (
    <div className="flex min-h-13 shrink-0 items-center gap-1 border-b border-line px-2 max-[374px]:flex-wrap max-[374px]:py-1 md:h-11 md:min-h-0 md:px-4">
      <label className="flex h-10 min-w-0 flex-1 items-center gap-2 max-[374px]:basis-full rounded-md px-2 text-muted focus-within:outline-2 focus-within:outline-accent md:h-8 md:max-w-72">
        <Search aria-hidden size={16} className="shrink-0" />
        <input
          ref={input}
          type="search"
          aria-label="Search issues"
          placeholder="Search issues"
          autoComplete="off"
          defaultValue={filter.query}
          onChange={(event) => search(event.target.value)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Escape") {
              event.preventDefault();
              if (event.currentTarget.value) {
                event.currentTarget.value = "";
                search("");
              } else event.currentTarget.blur();
            } else if (event.key === "Enter" || event.key === "ArrowDown") {
              event.preventDefault();
              moveFocus("down");
            }
          }}
          className="w-full min-w-0 bg-transparent text-text outline-none placeholder:text-muted max-md:text-input"
        />
      </label>
      <FilterPicker filter={filter} property="status" />
      <FilterPicker filter={filter} property="priority" />
      {isFiltered(filter) && (
        <button
          type="button"
          onClick={() => setFilter(NO_FILTER)}
          className="h-10 rounded-md px-2 text-muted hover:bg-hover hover:text-text md:h-8"
        >
          Clear
        </button>
      )}
      <button
        type="button"
        aria-label="Command menu"
        title="Command menu (Ctrl+K)"
        onClick={onOpenMenu}
        className="ml-auto grid size-10 shrink-0 place-items-center rounded-md text-muted hover:bg-hover hover:text-text md:size-8"
      >
        <Command aria-hidden size={16} />
      </button>
    </div>
  );
}

export function NoMatches() {
  return (
    <div className="grid h-full place-content-center justify-items-center gap-3 px-4 text-center">
      <p className="text-base font-medium">No issues match your search and filters</p>
      <button type="button" onClick={() => setFilter(NO_FILTER)} className="h-touch rounded-md border border-line px-4 hover:bg-hover md:h-8">
        Clear search and filters
      </button>
    </div>
  );
}
