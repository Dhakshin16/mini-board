"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { PRIORITIES, STATUSES, type Priority, type StatusId } from "@/lib/issues";
import { PriorityIcon, StatusIcon } from "./IssueIcons";

interface PickerProps<T extends string> {
  /** What is being changed, for example "Status of PRA-4". */
  label: string;
  value: T;
  onPick: (value: T) => void;
  /** Show the name beside the icon, as in the issue form. */
  showName?: boolean;
}

interface Option<T extends string> {
  id: T;
  name: string;
}

export const StatusPicker = (props: PickerProps<StatusId>) => (
  <Picker {...props} name="status" options={STATUSES} icon={(id) => <StatusIcon status={id} />} />
);

export const PriorityPicker = (props: PickerProps<Priority>) => (
  <Picker {...props} name="priority" options={PRIORITIES} icon={(id) => <PriorityIcon priority={id} />} />
);

type Shared<T extends string> = PickerProps<T> & { options: readonly Option<T>[]; icon: (id: T) => ReactNode };

function Picker<T extends string>({ name, ...props }: Shared<T> & { name: string }) {
  const { label, value, options, icon, showName } = props;
  const [open, setOpen] = useState(false);
  const wasOpen = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  const current = options.find((option) => option.id === value)!;
  return (
    <span data-picker={name} className="relative z-10 shrink-0">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${label}: ${current.name}`}
        // Pressing the button while the menu is open closes the menu first. Remember that,
        // so the click that follows does not open it again.
        onPointerDown={() => (wasOpen.current = open)}
        onClick={() => {
          setOpen(!wasOpen.current);
          wasOpen.current = false;
        }}
        className={
          showName
            ? "flex h-touch items-center gap-2 rounded-md border border-line px-3 hover:bg-hover md:h-8"
            : "grid size-9 place-items-center rounded-sm hover:bg-hover md:size-7"
        }
      >
        {icon(value)}
        {showName && current.name}
      </button>
      {open && <Menu {...props} anchor={button} onClose={() => setOpen(false)} />}
    </span>
  );
}

/** A browser popover: it sits above everything, and closes on Escape or an outside click. */
function Menu<T extends string>({
  label,
  value,
  onPick,
  options,
  icon,
  anchor,
  onClose,
}: Shared<T> & { anchor: React.RefObject<HTMLButtonElement | null>; onClose: () => void }) {
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = menu.current!;
    element.showPopover();
    // On phones CSS makes it a bottom sheet instead.
    if (window.matchMedia("(min-width: 768px)").matches) {
      const button = anchor.current!.getBoundingClientRect();
      const { width, height } = element.getBoundingClientRect();
      const below = button.bottom + 4;
      const top = below + height > window.innerHeight - 8 ? Math.max(8, button.top - height - 4) : below;
      const left = Math.max(8, Math.min(button.left, window.innerWidth - width - 8));
      Object.assign(element.style, { inset: "auto", top: `${top}px`, left: `${left}px` });
    }
    element.querySelector<HTMLElement>("[aria-checked=true]")?.focus({ preventScroll: true });
    // The menu does not follow its button, so close it if the page moves underneath.
    const close = () => element.hidePopover();
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [anchor]);

  function onKeyDown(event: KeyboardEvent) {
    const items = [...menu.current!.querySelectorAll<HTMLElement>("[role=menuitemradio]")];
    const index = items.indexOf(document.activeElement as HTMLElement);
    let next: HTMLElement | undefined;
    if (event.key === "ArrowDown") next = items[(index + 1) % items.length];
    else if (event.key === "ArrowUp") next = items.at(index - 1);
    else if (event.key === "Home") next = items[0];
    else if (event.key === "End") next = items.at(-1);
    else if (event.key === "Tab") {
      event.preventDefault();
      menu.current!.hidePopover();
    } else if (event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey) {
      // Typing a letter jumps to the next option that starts with it.
      const letter = event.key.toLowerCase();
      next = [...items.slice(index + 1), ...items].find((item) => item.textContent!.toLowerCase().startsWith(letter));
    }
    if (next) {
      event.preventDefault();
      next.focus();
    }
  }

  return (
    <div
      ref={menu}
      popover="auto"
      role="menu"
      aria-label={label}
      onKeyDown={onKeyDown}
      onToggle={(event) => event.newState === "closed" && onClose()}
      className="min-w-48 rounded-lg border border-line bg-raised p-1 text-text shadow-lg max-md:inset-x-0 max-md:top-auto max-md:bottom-0 max-md:m-0 max-md:w-full max-md:max-w-none max-md:rounded-b-none max-md:pb-6"
    >
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="menuitemradio"
          aria-checked={option.id === value}
          tabIndex={-1}
          onClick={() => {
            menu.current!.hidePopover();
            onPick(option.id);
          }}
          className="flex h-touch w-full items-center gap-2 rounded-md px-2 text-left hover:bg-hover focus:bg-hover focus-visible:-outline-offset-2 md:h-8"
        >
          {icon(option.id)}
          {option.name}
          {option.id === value && <Check aria-hidden size={14} className="ml-auto text-muted" />}
        </button>
      ))}
    </div>
  );
}
