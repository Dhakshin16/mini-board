"use client";

import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { filterToSearch, parseFilter, type Filter } from "@/lib/filter";

/** The filter lives in the URL, so refresh, Back and shared links all work. */
export function useFilter(): Filter {
  const params = useSearchParams();
  return useMemo(() => parseFilter(params), [params]);
}

/** Menus add a Back step. Typing replaces the current one, so Back does not go letter by letter. */
export function setFilter(filter: Filter, history: "push" | "replace" = "push") {
  const url = window.location.pathname + filterToSearch(filter);
  if (history === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}
