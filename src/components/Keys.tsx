import { shortcutKeys } from "@/lib/shortcuts";

// Only rendered inside menus that open after a click or key, so this never runs on the server.
const isMac = () => /mac|iphone|ipad/i.test(navigator.userAgent);

export function Keys({ shortcut }: { shortcut: string }) {
  return (
    <span className="flex shrink-0 gap-1">
      {shortcutKeys(shortcut, isMac()).map((key) => (
        <kbd key={key} className="min-w-5 rounded-sm border border-line px-1 text-center font-sans text-xs text-muted">
          {key}
        </kbd>
      ))}
    </span>
  );
}
