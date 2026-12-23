"use client";

import { useStore } from "zustand";
import { createSelection, type Selection } from "@/lib/selection";

export const selection = createSelection();

export const useSelection = <T,>(selector: (state: Selection) => T) => useStore(selection, selector);
export const useSelected = (id: string) => useSelection((state) => state.ids.has(id));
