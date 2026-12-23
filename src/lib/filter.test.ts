import { describe, expect, it } from "vitest";
import { apply, editIssues, invert, moveIssue } from "./commands";
import { applyFilter, filterToSearch, matches, NO_FILTER, parseFilter, type Filter } from "./filter";
import type { Issues } from "./issues";
import { column } from "./order";
import { sampleIssues } from "./sample";
import { shortcutKeys, shortcutOf } from "./shortcuts";

const issues: Issues = Object.fromEntries(sampleIssues().map((issue) => [issue.id, issue]));
const shown = (filter: Partial<Filter>, from = issues) =>
  Object.values(applyFilter(from, { ...NO_FILTER, ...filter })).map((issue) => issue.number);

describe("filter", () => {
  it("survives a round trip through the URL", () => {
    const filter: Filter = { query: "50% & más தமிழ்", status: ["todo", "done"], priority: ["urgent"] };
    expect(parseFilter(new URLSearchParams(filterToSearch(filter)))).toEqual(filter);
    expect(filterToSearch(NO_FILTER)).toBe("");
  });

  it("ignores unknown values in a link", () => {
    expect(parseFilter(new URLSearchParams("status=todo,hacked&priority=&x=1"))).toEqual({ ...NO_FILTER, status: ["todo"] });
  });

  it("combines search, status and priority", () => {
    expect(shown({ query: "undo" })).toEqual([3]);
    expect(shown({ query: "pra-4" })).toEqual([4]);
    expect(shown({ query: "bug you" })).toEqual([3]);
    expect(shown({ status: ["todo", "done"], priority: ["high"] })).toEqual([1, 4]);
    expect(shown({ query: "nothing like this" })).toEqual([]);
    expect(shown({})).toHaveLength(7);
  });

  it("matches words in any order, without case or accents, and in other scripts", () => {
    expect(matches("Save issues to IndexedDB", "indexeddb  save")).toBe(true);
    expect(matches("Résumé upload", "resume")).toBe(true);
    expect(matches("தமிழ் title", "தமிழ்")).toBe(true);
    expect(matches("கி", "கு")).toBe(false);
  });

  it("restores status and position on undo, even when the filter hides the card", () => {
    const status = { ...NO_FILTER, status: ["todo" as const] };
    const [first, second] = column(applyFilter(issues, status), "todo");
    const command = moveIssue(issues, first.id, "progress", "end", 5)!;
    const moved = apply(issues, command);
    expect(shown(status, moved)).toEqual([second.number]);
    // The filter changes to something that hides it, then the user presses undo.
    expect(shown({ query: "zzz" }, moved)).toEqual([]);
    expect(apply(moved, invert(command))).toEqual(issues);
  });

  it("hides an issue that stops matching after an edit", () => {
    const after = apply(issues, editIssues(issues, ["sample-3"], { priority: "low" }, 5)!);
    expect(shown({ priority: ["urgent"] }, after)).toEqual([]);
  });
});

describe("shortcuts", () => {
  const press = (key: string, held: Partial<KeyboardEvent> = {}) =>
    shortcutOf({ key, ctrlKey: false, metaKey: false, shiftKey: false, ...held });

  it("reads keys the same way on every keyboard", () => {
    expect(press("c")).toBe("c");
    expect(press("C", { shiftKey: true })).toBe("shift+c");
    expect(press("Z", { ctrlKey: true, shiftKey: true })).toBe("mod+shift+z");
    expect(press("z", { metaKey: true })).toBe("mod+z");
    expect(press("?", { shiftKey: true })).toBe("?");
    expect(press("/")).toBe("/");
    expect(press("ArrowUp", { ctrlKey: true, shiftKey: true })).toBe("mod+shift+arrowup");
  });

  it("shows the right names", () => {
    expect(shortcutKeys("mod+shift+arrowup", false)).toEqual(["Ctrl", "Shift", "↑"]);
    expect(shortcutKeys("mod+k", true)).toEqual(["⌘", "K"]);
  });
});
