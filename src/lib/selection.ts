import { createStore } from "zustand/vanilla";

export interface Selection {
  ids: ReadonlySet<string>;
  /** Where a range starts: the last issue picked on its own. */
  anchor: string | null;
  toggle(id: string): void;
  /** Selects everything from the anchor to `id`. `order` is the issues as shown on screen. */
  selectTo(id: string, order: string[]): void;
  selectAll(order: string[]): void;
  /** Drops issues that are no longer on screen, so a bulk change never touches something hidden. */
  keepOnly(shown: (id: string) => boolean): void;
  clear(): void;
}

/** Kept apart from the board data: it is not saved, synced or undone. */
export function createSelection() {
  return createStore<Selection>()((set, get) => ({
    ids: new Set(),
    anchor: null,
    toggle(id) {
      const ids = new Set(get().ids);
      if (!ids.delete(id)) ids.add(id);
      set({ ids, anchor: id });
    },
    selectTo(id, order) {
      const { anchor, ids } = get();
      const from = anchor === null || !ids.has(anchor) ? -1 : order.indexOf(anchor);
      const to = order.indexOf(id);
      if (from === -1 || to === -1) return set({ ids: new Set([...ids, id]), anchor: id });
      set({ ids: new Set(order.slice(Math.min(from, to), Math.max(from, to) + 1)) });
    },
    selectAll: (order) => set({ ids: new Set(order), anchor: order[0] ?? null }),
    keepOnly(shown) {
      const ids = [...get().ids].filter(shown);
      if (ids.length < get().ids.size) set({ ids: new Set(ids) });
    },
    clear() {
      if (get().ids.size > 0) set({ ids: new Set(), anchor: null });
    },
  }));
}
