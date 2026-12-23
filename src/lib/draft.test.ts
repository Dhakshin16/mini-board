import { afterEach, describe, expect, it, vi } from "vitest";
import { readDraft, writeDraft } from "./draft";

function stubStorage() {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
  });
  return data;
}
afterEach(() => vi.unstubAllGlobals());

describe("drafts", () => {
  it("are kept per issue and removed when empty", () => {
    const data = stubStorage();
    writeDraft("new", { title: "Half a ti" });
    writeDraft("a", { priority: "high" });
    expect(readDraft("new")).toEqual({ title: "Half a ti" });
    writeDraft("new", {});
    expect(readDraft("new")).toEqual({});
    expect(data.size).toBe(1);
  });

  it("ignore damaged data and blocked storage", () => {
    const data = stubStorage();
    data.set("mini-board:draft:new", '{"priority":"huge"}');
    expect(readDraft("new")).toEqual({});
    vi.stubGlobal("localStorage", undefined);
    expect(readDraft("new")).toEqual({});
    expect(() => writeDraft("new", { title: "x" })).not.toThrow();
  });
});
