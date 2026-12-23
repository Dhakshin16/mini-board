"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import type { Filter } from "@/lib/filter";
import { PRIORITIES, STATUSES, type Priority, type StatusId } from "@/lib/issues";
import { PriorityIcon, StatusIcon } from "./IssueIcons";
import { setFilter } from "./useFilter";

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

interface Choices<T extends string> {
  label: string;
  options: readonly Option<T>[];
  icon: (id: T) => ReactNode;
}

function Picker<T extends string>({
  name,
  value,
  onPick,
  showName,
  ...choices
}: PickerProps<T> & Choices<T> & { name: string }) {
  const { button, open, close, buttonProps } = useMenuButton();
  const current = choices.options.find((option) => option.id === value)!;
  return (
    <span data-picker={name} className="relative z-10 shrink-0">
      <button
        ref={button}
        {...buttonProps}
        aria-label={`${choices.label}: ${current.name}`}
        className={
          showName
            ? "flex h-touch items-center gap-2 rounded-md border border-line px-3 hover:bg-hover md:h-8"
            : "relative grid size-9 place-items-center rounded-sm hover:bg-hover md:size-7 max-md:before:absolute max-md:before:-inset-1"
        }
      >
        {choices.icon(value)}
        {showName && current.name}
      </button>
      {open && <Menu {...choices} selected={[value]} onPick={onPick} anchor={button} onClose={close} />}
    </span>
  );
}

const PROPERTIES = {
  status: { name: "Status", options: STATUSES, icon: (id: string) => <StatusIcon status={id as StatusId} /> },
  priority: { name: "Priority", options: PRIORITIES, icon: (id: string) => <PriorityIcon priority={id as Priority} /> },
};

/** Chooses any number of values. The menu stays open between picks. */
export function FilterPicker({ filter, property }: { filter: Filter; property: keyof typeof PROPERTIES }) {
  const { button, open, close, buttonProps } = useMenuButton();
  const { name, options, icon } = PROPERTIES[property];
  const selected: string[] = filter[property];
  return (
    <>
      <button
        ref={button}
        {...buttonProps}
        aria-label={`Filter by ${property}${selected.length > 0 ? `, ${selected.length} chosen` : ""}`}
        className={`flex h-10 shrink-0 items-center gap-1.5 rounded-md px-2 hover:bg-hover md:h-8 ${
          selected.length > 0 ? "text-text" : "text-muted"
        }`}
      >
        {name}
        {selected.length > 0 && (
          <span className="min-w-5 rounded-sm bg-accent px-1 text-center text-xs text-on-accent tabular-nums">{selected.length}</span>
        )}
      </button>
      {open && (
        <Menu
          multiple
          label={`Filter by ${property}`}
          options={options}
          icon={icon}
          selected={selected}
          anchor={button}
          onClose={close}
          onPick={(id) =>
            setFilter({
              ...filter,
              [property]: selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id],
            })
          }
        />
      )}
    </>
  );
}

type Property = keyof typeof PROPERTIES;
type ValueOf<P extends Property> = P extends "status" ? StatusId : Priority;

/** Sets one value on many issues. A value is ticked only when they all share it. */
export function BulkPicker<P extends Property>({
  property,
  values,
  onPick,
}: {
  property: P;
  values: ValueOf<P>[];
  onPick: (value: ValueOf<P>) => void;
}) {
  const { button, open, close, buttonProps } = useMenuButton();
  const { name, options, icon } = PROPERTIES[property];
  const different = new Set<string>(values);
  return (
    <span data-picker={property}>
      <button
        ref={button}
        {...buttonProps}
        aria-label={`${name} of selected issues`}
        className="h-touch rounded-md px-3 hover:bg-hover md:h-8"
      >
        {name}
      </button>
      {open && (
        <Menu
          label={`${name} of selected issues`}
          options={options as readonly Option<string>[]}
          icon={icon}
          selected={different.size === 1 ? [...different] : []}
          anchor={button}
          onClose={close}
          onPick={(id) => onPick(id as ValueOf<P>)}
        />
      )}
    </span>
  );
}

function useMenuButton() {
  const [open, setOpen] = useState(false);
  const wasOpen = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  return {
    button,
    open,
    close: () => setOpen(false),
    buttonProps: {
      type: "button" as const,
      "aria-haspopup": "menu" as const,
      "aria-expanded": open,
      // Pressing the button while the menu is open closes the menu first. Remember that,
      // so the click that follows does not open it again.
      onPointerDown: () => {
        wasOpen.current = open;
      },
      onClick: () => {
        setOpen(!wasOpen.current);
        wasOpen.current = false;
      },
    },
  };
}

/** A browser popover: it sits above everything, and closes on Escape or an outside click. */
function Menu<T extends string>({
  label,
  options,
  icon,
  selected,
  multiple = false,
  onPick,
  anchor,
  onClose,
}: Choices<T> & {
  selected: T[];
  multiple?: boolean;
  onPick: (value: T) => void;
  anchor: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}) {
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
    const first = element.querySelector<HTMLElement>("[aria-checked=true]") ?? element.querySelector<HTMLElement>("button");
    first?.focus({ preventScroll: true });
    // The menu does not follow its button, so close it if the page moves underneath.
    const close = () => element.hidePopover();
    // A filter button never scrolls, but its choices make the list behind it scroll.
    if (!multiple) window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [anchor, multiple]);

  function onKeyDown(event: KeyboardEvent) {
    const items = [...menu.current!.querySelectorAll<HTMLElement>("[role^=menuitem]")];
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
          role={multiple ? "menuitemcheckbox" : "menuitemradio"}
          aria-checked={selected.includes(option.id)}
          tabIndex={-1}
          onClick={() => {
            if (!multiple) menu.current!.hidePopover();
            onPick(option.id);
          }}
          className="flex h-touch w-full items-center gap-2 rounded-md px-2 text-left hover:bg-hover focus:bg-hover focus-visible:-outline-offset-2 md:h-8"
        >
          {icon(option.id)}
          {option.name}
          {selected.includes(option.id) && <Check aria-hidden size={14} className="ml-auto text-muted" />}
        </button>
      ))}
    </div>
  );
}
