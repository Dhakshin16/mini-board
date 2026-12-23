import { describe, expect, it } from "vitest";
import { createSelection } from "./selection";

const order = ["a", "b", "c", "d", "e"];

describe("selection", () => {
  it("adds and removes one issue at a time", () => {
    const store = createSelection();
    store.getState().toggle("a");
    store.getState().toggle("c");
    store.getState().toggle("a");
    expect([...store.getState().ids]).toEqual(["c"]);
  });

  it("grows, shrinks and flips a range around the first issue", () => {
    const store = createSelection();
    const to = (id: string) => (store.getState().selectTo(id, order), [...store.getState().ids]);
    store.getState().toggle("c");
    expect(to("e")).toEqual(["c", "d", "e"]);
    expect(to("d")).toEqual(["c", "d"]);
    expect(to("a")).toEqual(["a", "b", "c"]);
  });

  it("starts a new range when there is nothing to start from", () => {
    const store = createSelection();
    store.getState().selectTo("b", order);
    expect([...store.getState().ids]).toEqual(["b"]);
    store.getState().selectTo("d", order);
    expect([...store.getState().ids]).toEqual(["b", "c", "d"]);
  });

  it("forgets issues that are no longer shown, for good", () => {
    const store = createSelection();
    store.getState().selectAll(order);
    store.getState().keepOnly((id) => id !== "b");
    store.getState().keepOnly(() => true);
    expect([...store.getState().ids]).toEqual(["a", "c", "d", "e"]);
  });
});
