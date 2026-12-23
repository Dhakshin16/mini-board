import { describe, expect, it } from "vitest";
import { apply, createIssue, deleteIssues, editIssues, invert, moveIssue, setStatus, toggleLabel, type Command } from "./commands";
import { issueSchema, LABELS, STATUSES, type Issue, type Issues, type StatusId } from "./issues";
import { column, stepFrom, type Direction } from "./order";

const NOW = 1_000;

function board(...rows: [id: string, statusId: StatusId][]): Issues {
  return rows.reduce<Issues>(
    (issues, [id, statusId]) => apply(issues, createIssue(issues, { title: id, statusId }, id, 1)),
    {},
  );
}
const ids = (issues: Issues, statusId: StatusId) => column(issues, statusId).map((issue) => issue.id);
const run = (issues: Issues, command: Command | null) => apply(issues, command!);

describe("ordering", () => {
  it("keeps hidden cards in order when dropping between two visible ones", () => {
    // The user sees only a and d; h1 and h2 are hidden by a filter.
    const issues = board(["a", "todo"], ["h1", "todo"], ["h2", "todo"], ["d", "todo"], ["x", "backlog"]);
    expect(ids(run(issues, moveIssue(issues, "x", "todo", { before: "d" }, NOW)), "todo")).toEqual(["a", "h1", "h2", "x", "d"]);
    expect(ids(run(issues, moveIssue(issues, "x", "todo", { after: "a" }, NOW)), "todo")).toEqual(["a", "x", "h1", "h2", "d"]);
  });

  it("writes one record per move", () => {
    const issues = board(["a", "todo"], ["b", "todo"], ["c", "todo"]);
    expect(moveIssue(issues, "c", "todo", { before: "a" }, NOW)!.changes).toHaveLength(1);
  });

  it("goes to the end when the neighbour has gone", () => {
    const issues = board(["a", "todo"], ["x", "backlog"]);
    expect(ids(run(issues, moveIssue(issues, "x", "todo", { before: "gone" }, NOW)), "todo")).toEqual(["a", "x"]);
  });

  it("copes with two cards that share an order key", () => {
    const issues = board(["a", "todo"], ["b", "todo"], ["x", "backlog"]);
    const clash = { ...issues, b: { ...issues.b, orderKey: issues.a.orderKey } };
    expect(ids(run(clash, moveIssue(clash, "x", "todo", { after: "a" }, NOW)), "todo")).toContain("x");
  });
});

describe("keyboard moves", () => {
  const issues = board(["a", "todo"], ["b", "todo"], ["c", "todo"], ["x", "progress"]);
  const step = (id: string, direction: Direction) => {
    const target = stepFrom(issues, id, direction)!;
    return run(issues, moveIssue(issues, id, target.statusId, target.position, NOW));
  };

  it("go one place up or down, and stop at the ends", () => {
    expect(ids(step("c", "up"), "todo")).toEqual(["a", "c", "b"]);
    expect(ids(step("a", "down"), "todo")).toEqual(["b", "a", "c"]);
    expect(stepFrom(issues, "a", "up")).toBeNull();
    expect(stepFrom(issues, "c", "down")).toBeNull();
  });

  it("go sideways at the same height, and into empty columns", () => {
    expect(ids(step("a", "right"), "progress")).toEqual(["a", "x"]);
    expect(ids(step("c", "right"), "progress")).toEqual(["x", "c"]);
    expect(ids(step("b", "left"), "backlog")).toEqual(["b"]);
    const done = board(["z", "cancelled"]);
    expect(stepFrom(done, "z", "right")).toBeNull();
  });

  it("skip over hidden cards as one step", () => {
    // Only a and c are visible; b is hidden by a filter.
    const visible = { a: issues.a, c: issues.c };
    const target = stepFrom(visible, "c", "up")!;
    expect(ids(run(issues, moveIssue(issues, "c", target.statusId, target.position, NOW)), "todo")).toEqual(["c", "a", "b"]);
  });
});

describe("builders", () => {
  it("return null when nothing changes, so history has no empty steps", () => {
    const issues = board(["a", "todo"], ["b", "todo"]);
    expect(moveIssue(issues, "a", "todo", { before: "b" }, NOW)).toBeNull();
    expect(moveIssue(issues, "a", "todo", { before: "a" }, NOW)).toBeNull();
    expect(setStatus(issues, ["a"], "todo", NOW)).toBeNull();
    expect(editIssues(issues, ["a"], { title: "a" }, NOW)).toBeNull();
    expect(moveIssue(issues, "missing", "done", "end", NOW)).toBeNull();
  });

  it("save a title, priority and status change as one undo step", () => {
    const issues = board(["a", "todo"], ["z", "done"]);
    const command = editIssues(issues, ["a"], { title: "new", priority: "high", statusId: "done" }, NOW)!;
    const after = apply(issues, command);
    expect(after.a).toMatchObject({ title: "new", priority: "high" });
    expect(ids(after, "done")).toEqual(["z", "a"]);
    expect(apply(after, invert(command))).toEqual(issues);
  });

  it("ignore deleted issues", () => {
    const issues = board(["a", "todo"]);
    const after = run(issues, deleteIssues(issues, ["a"], NOW));
    expect(ids(after, "todo")).toEqual([]);
    expect(moveIssue(after, "a", "done", "end", NOW)).toBeNull();
  });

  it("change an issue once even if its id is passed twice", () => {
    const issues = board(["a", "todo"]);
    expect(setStatus(issues, ["a", "a"], "done", NOW)!.changes).toHaveLength(1);
  });

  it("reject empty and very long titles, and trim spaces", () => {
    expect(() => createIssue({}, { title: "   " }, "a", NOW)).toThrow("Add a title");
    expect(() => createIssue({}, { title: "x".repeat(201) }, "a", NOW)).toThrow("under 200");
    expect(apply({}, createIssue({}, { title: "  hi " }, "a", NOW)).a.title).toBe("hi");
  });

  it("never reuse the number of a deleted issue", () => {
    const issues = board(["a", "todo"], ["b", "todo"]);
    const after = run(issues, deleteIssues(issues, ["b"], NOW));
    expect(apply(after, createIssue(after, { title: "c" }, "c", NOW)).c.number).toBe(3);
  });
});

describe("assignee and labels", () => {
  it("leave the other fields alone", () => {
    const issues = run(board(["a", "todo"]), toggleLabel(board(["a", "todo"]), ["a"], "bug", NOW));
    const assigned = run(issues, editIssues(issues, ["a"], { assigneeId: "asha" }, NOW));
    const renamed = run(assigned, editIssues(assigned, ["a"], { title: "new" }, NOW));
    expect(renamed.a).toMatchObject({ title: "new", assigneeId: "asha", labelIds: ["bug"] });
  });

  it("add a label to all when only some have it, then remove it from all", () => {
    let issues = board(["a", "todo"], ["b", "todo"]);
    issues = run(issues, toggleLabel(issues, ["a"], "docs", NOW));
    const add = toggleLabel(issues, ["a", "b"], "docs", NOW)!;
    expect(add.label).toBe("Added Docs to PRA-2");
    issues = apply(issues, add);
    expect([issues.a.labelIds, issues.b.labelIds]).toEqual([["docs"], ["docs"]]);
    const remove = toggleLabel(issues, ["a", "b"], "docs", NOW)!;
    expect(remove.label).toBe("Removed Docs from 2 issues");
    expect(apply(issues, remove).a.labelIds).toEqual([]);
  });

  it("undo a label even after another tab sent back an equal copy", () => {
    const issues = board(["a", "todo"]);
    const command = toggleLabel(issues, ["a"], "bug", NOW)!;
    const copied = structuredClone(apply(issues, command));
    expect(apply(copied, invert(command)).a.labelIds).toEqual([]);
  });

  it("load issues saved before these fields existed", () => {
    const old: Partial<Issue> = { ...board(["a", "todo"]).a };
    delete old.assigneeId;
    delete old.labelIds;
    expect(issueSchema.parse(old)).toMatchObject({ assigneeId: "none", labelIds: [] });
  });
});

describe("undo", () => {
  it("reverses a bulk change in one step, positions included", () => {
    const issues = board(["a", "todo"], ["b", "todo"], ["c", "todo"], ["z", "done"]);
    const command = setStatus(issues, ["a", "c"], "done", NOW)!;
    const after = apply(issues, command);
    expect(ids(after, "done")).toEqual(["z", "a", "c"]);
    expect(apply(after, invert(command))).toEqual(issues);
  });

  it("does not overwrite a newer edit from another tab", () => {
    const issues = board(["a", "todo"]);
    const command = setStatus(issues, ["a"], "progress", NOW)!;
    const after = apply(issues, command);
    // Another tab moves it to Done and renames it.
    const remote = { a: { ...after.a, statusId: "done", title: "renamed", updatedAt: 2_000 } as Issue };
    const undone = apply(remote, invert(command)).a;
    expect(undone).toMatchObject({ statusId: "done", title: "renamed", updatedAt: 2_000 });
  });

  it("returns to the exact start after any random sequence, and redo returns to the exact end", () => {
    for (let seed = 1; seed <= 200; seed++) {
      let state = seed;
      const random = (max: number) => {
        state = (state * 48_271) % 2_147_483_647;
        return state % max;
      };
      const start = board(["a", "todo"], ["b", "todo"], ["c", "backlog"], ["d", "done"], ["e", "progress"]);
      const history: Command[] = [];
      let issues = start;
      for (let step = 0; step < 40; step++) {
        const all = Object.keys(issues);
        const pick = () => all[random(all.length)];
        const status = STATUSES[random(STATUSES.length)].id;
        const now = 100 + step;
        const command = [
          () => createIssue(issues, { title: `new ${step}`, statusId: status }, `n${step}`, now),
          () => editIssues(issues, [pick()], { title: `edit ${random(5)}` }, now),
          () => editIssues(issues, [...new Set([pick(), pick()])], { priority: "high" }, now),
          () => setStatus(issues, [...new Set([pick(), pick(), pick()])], status, now),
          () => moveIssue(issues, pick(), status, random(2) ? { before: pick() } : { after: pick() }, now),
          () => deleteIssues(issues, [pick()], now),
          () => toggleLabel(issues, [pick(), pick()], LABELS[random(LABELS.length)].id, now),
          () => editIssues(issues, [pick()], { assigneeId: random(2) ? "you" : "ben" }, now),
        ][random(8)]();
        if (!command) continue;
        history.push(command);
        issues = apply(issues, command);
      }
      const undone = history.toReversed().reduce((current, command) => apply(current, invert(command)), issues);
      expect(undone, `seed ${seed}`).toEqual(start);
      expect(history.reduce(apply, undone), `seed ${seed}`).toEqual(issues);
    }
  });
});
