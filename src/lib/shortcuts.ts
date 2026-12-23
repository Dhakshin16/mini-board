/**
 * Shortcuts are written as text: "c", "mod+z", "mod+shift+arrowup", "?".
 * "mod" is Ctrl, or Command on a Mac.
 */
export function shortcutOf(event: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "shiftKey">): string {
  const key = event.key.toLowerCase();
  // Symbols such as "?" already include Shift, and need it on some keyboards but not others.
  const isSymbol = key.length === 1 && key.toUpperCase() === key;
  return [(event.ctrlKey || event.metaKey) && "mod", event.shiftKey && !isSymbol && "shift", key]
    .filter(Boolean)
    .join("+");
}

const NAMES: Record<string, string> = {
  arrowup: "↑",
  arrowdown: "↓",
  arrowleft: "←",
  arrowright: "→",
  enter: "Enter",
  escape: "Esc",
  shift: "Shift",
};

/** The keys to show, for example ["Ctrl", "Shift", "Z"]. */
export const shortcutKeys = (shortcut: string, mac: boolean) =>
  shortcut.split("+").map((key) => (key === "mod" ? (mac ? "⌘" : "Ctrl") : (NAMES[key] ?? key.toUpperCase())));
