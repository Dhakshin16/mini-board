"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { matches, searchText } from "@/lib/filter";
import { issueKey, type Issues } from "@/lib/issues";
import type { Action } from "./actions";
import { Keys } from "./Keys";
import { Modal } from "./Modal";

const ISSUE_LIMIT = 8;

interface Props {
  /** Commands in display order. The ones for the focused issue come first. */
  actions: Action[];
  issues: Issues;
  onOpen: (id: string) => void;
  onClose: () => void;
}

interface Item {
  id: string;
  title: string;
  heading: string;
  shortcut?: string;
  run: () => unknown;
}

export function CommandMenu({ actions, issues, onOpen, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const chosen = useRef<Item>(undefined);
  const id = useId();

  const items: Item[] = actions
    .filter((action) => !action.keyOnly && matches(action.title, query))
    .map((action) => ({ ...action, heading: action.group, shortcut: action.keys?.[0] }));
  if (query.trim()) {
    const found = Object.values(issues)
      .filter((issue) => issue.deletedAt === null && matches(searchText(issue), query))
      .slice(0, ISSUE_LIMIT);
    for (const issue of found)
      items.push({
        id: `issue-${issue.id}`,
        title: `${issueKey(issue)} ${issue.title}`,
        heading: "Open an issue",
        run: () => onOpen(issue.id),
      });
  }
  const headings = [...new Set(items.map((item) => item.heading))];

  useEffect(() => {
    list.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
  }, [active, query]);

  function choose(item: Item | undefined) {
    if (!item) return;
    // Runs after closing, when focus is back on the issue that the command is about.
    chosen.current = item;
    dialog.current!.close();
  }

  function onKeyDown(event: KeyboardEvent) {
    // Enter while composing Tamil, Japanese and so on confirms the text, not the command.
    if (event.nativeEvent.isComposing || items.length === 0) return;
    if (event.key === "ArrowDown") setActive((active + 1) % items.length);
    else if (event.key === "ArrowUp") setActive((active - 1 + items.length) % items.length);
    else if (event.key === "Enter") choose(items[active]);
    else return;
    event.preventDefault();
  }

  return (
    <Modal
      ref={dialog}
      label="Command menu"
      onClose={() => {
        onClose();
        chosen.current?.run();
      }}
      className="mx-auto mt-[12dvh] w-[min(600px,calc(100vw-32px))] overflow-hidden"
    >
      <input
        autoFocus
        role="combobox"
        aria-label="Type a command or search issues"
        aria-expanded
        aria-controls={`${id}-list`}
        aria-activedescendant={items[active] && `${id}-${items[active].id}`}
        placeholder="Type a command or search issues"
        autoComplete="off"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        className="h-12 w-full border-b border-line bg-transparent px-4 text-base outline-none max-md:text-input placeholder:text-muted"
      />
      <div ref={list} id={`${id}-list`} role="listbox" aria-label="Commands" className="max-h-[50dvh] overflow-y-auto p-1">
        {headings.map((heading) => (
          <div key={heading} role="group" aria-label={heading}>
            <p aria-hidden className="px-3 pt-2 pb-1 text-xs text-muted">
              {heading}
            </p>
            {items.map(
              (item, index) =>
                item.heading === heading && (
                  <div
                    key={item.id}
                    id={`${id}-${item.id}`}
                    role="option"
                    aria-selected={index === active}
                    onPointerMove={() => setActive(index)}
                    onClick={() => choose(item)}
                    className="flex min-h-touch cursor-pointer items-center justify-between gap-3 rounded-md px-3 aria-selected:bg-hover md:min-h-9"
                  >
                    <span dir="auto" className="truncate">
                      {item.title}
                    </span>
                    {item.shortcut && <Keys shortcut={item.shortcut} />}
                  </div>
                ),
            )}
          </div>
        ))}
      </div>
      <p role="status" className={items.length === 0 ? "px-4 pb-4 text-muted" : "sr-only"}>
        {items.length === 0 ? "No commands or issues match" : `${items.length} results`}
      </p>
    </Modal>
  );
}
