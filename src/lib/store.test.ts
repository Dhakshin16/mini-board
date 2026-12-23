import { describe, expect, it, vi } from "vitest";
import { createIssue, editIssues, setStatus } from "./commands";
import type { Issue } from "./issues";
import type { Batch, Repository } from "./repository";
import { sampleIssues } from "./sample";
import { createBoardStore } from "./store";

/** A fake disk that can be told to fail, and that lets a test act as another tab. */
function fakeRepository() {
  const disk = new Map<string, unknown>();
  let listener: (batch: Batch) => void = () => {};
  const fake = {
    disk,
    failLoad: false,
    failWrite: false,
    fromOtherTab: (batch: Batch) => listener(batch),
    load: vi.fn(async () => {
      if (fake.failLoad) throw new Error("blocked");
      return [...disk.values()];
    }),
    write: vi.fn(async (batch: Batch) => {
      await Promise.resolve();
      if (fake.failWrite) throw new Error("full");
      batch.put.forEach((issue) => disk.set(issue.id, issue));
      batch.remove.forEach((id) => disk.delete(id));
    }),
    subscribe: (onChange: (batch: Batch) => void) => {
      listener = onChange;
      return () => {};
    },
  } satisfies Repository & Record<string, unknown>;
  return fake;
}

async function started(repository = fakeRepository()) {
  const store = createBoardStore(repository, sampleIssues);
  store.getState().start();
  await vi.waitFor(() => expect(store.getState().ready).toBe(true));
  await vi.waitFor(() => expect(store.getState().saving).not.toBe("saving"));
  return { repository, store, saved: () => vi.waitFor(() => expect(store.getState().saving).toBe("saved")) };
}
const toDone = (id: string) => (issues: Record<string, Issue>) => setStatus(issues, [id], "done", 5);
const onDisk = (repository: ReturnType<typeof fakeRepository>) => Object.fromEntries(repository.disk);

describe("board store", () => {
  it("saves the samples once and reads the same data after a restart", async () => {
    const first = await started();
    first.store.getState().run(toDone("sample-4"));
    await first.saved();
    const second = await started(first.repository);
    expect(second.store.getState().issues).toEqual(first.store.getState().issues);
    expect(second.store.getState().issues["sample-4"].statusId).toBe("done");
  });

  it("saves undo and redo too, and clears redo after a new edit", async () => {
    const { store, repository, saved } = await started();
    const before = store.getState().issues;
    store.getState().run((issues) => createIssue(issues, { title: "New" }, "new", 5));
    store.getState().undo();
    await saved();
    expect(store.getState().issues).toEqual(before);
    expect(repository.disk.has("new")).toBe(false);
    store.getState().redo();
    await saved();
    expect(repository.disk.has("new")).toBe(true);
    store.getState().undo();
    store.getState().run(toDone("sample-4"));
    expect(store.getState().redoStack).toEqual([]);
  });

  it("never replaces damaged data with samples, and says what it could not read", async () => {
    const repository = fakeRepository();
    const damaged = { id: "sample-1", title: "Still mine", statusId: "gone" };
    repository.disk.set("sample-1", damaged);
    const { store } = await started(repository);
    expect(store.getState().issues).toEqual({});
    expect(repository.disk.get("sample-1")).toEqual(damaged);
    expect(store.getState().notice?.text).toBe("1 saved issue could not be read");
  });

  it("ignores broken records from another tab", async () => {
    const { store, repository } = await started();
    const before = store.getState().issues;
    repository.fromOtherTab({ put: [{ id: "x", title: "" } as Issue], remove: [] });
    expect(store.getState().issues).toEqual(before);
  });

  it("keeps the edit on screen when saving fails, then saves it on retry", async () => {
    const { store, repository, saved } = await started();
    repository.failWrite = true;
    store.getState().run(toDone("sample-4"));
    await vi.waitFor(() => expect(store.getState().saving).toBe("failed"));
    expect(store.getState().issues["sample-4"].statusId).toBe("done");
    repository.failWrite = false;
    await store.getState().retry();
    await saved();
    expect(onDisk(repository)).toEqual(store.getState().issues);
  });

  it("writes the latest version when edits arrive during a save", async () => {
    const { store, repository, saved } = await started();
    for (const title of ["one", "two", "three"])
      store.getState().run((issues) => editIssues(issues, ["sample-4"], { title }, 5));
    await saved();
    expect(repository.disk.get("sample-4")).toMatchObject({ title: "three" });
  });

  it("works in memory when storage is blocked, and never overwrites saved work with samples", async () => {
    const repository = fakeRepository();
    const real = { ...sampleIssues()[3], title: "My real issue" };
    repository.disk.set(real.id, real);
    repository.failLoad = true;
    const { store, saved } = await started(repository);
    expect(store.getState().saving).toBe("failed");
    store.getState().run(toDone("sample-4"));
    store.getState().run((issues) => createIssue(issues, { title: "Made offline" }, "offline", 5));
    expect(repository.write).not.toHaveBeenCalled();
    repository.failLoad = false;
    await store.getState().retry();
    await saved();
    expect(Object.keys(store.getState().issues).sort()).toEqual(["offline", "sample-4"]);
    expect(repository.disk.get("sample-4")).toEqual(real);
  });

  it("skips damaged records instead of crashing", async () => {
    const repository = fakeRepository();
    repository.disk.set("good", { ...sampleIssues()[0], id: "good" });
    repository.disk.set("bad", { id: "bad", title: 7 });
    const { store } = await started(repository);
    expect(Object.keys(store.getState().issues)).toEqual(["good"]);
  });

  it("takes changes from another tab but keeps its own unsaved edit", async () => {
    const { store, repository } = await started();
    const { "sample-4": four, "sample-5": five } = store.getState().issues;
    repository.failWrite = true;
    store.getState().run(toDone("sample-4"));
    await vi.waitFor(() => expect(store.getState().saving).toBe("failed"));
    repository.fromOtherTab({ put: [{ ...four, title: "theirs" }, { ...five, title: "theirs" }], remove: ["sample-1"] });
    const { issues } = store.getState();
    expect(issues["sample-4"].statusId).toBe("done");
    expect(issues["sample-5"].title).toBe("theirs");
    expect(issues["sample-1"]).toBeUndefined();
  });
});
