import { app, type AppOptions } from "guardrayl";
import { describe, expect, it } from "vitest";
import { currentRoom, room } from "../index";

describe("room", () => {
  it.each<Partial<AppOptions>>([
    { transaction: { run: (work) => work(undefined) } },
    { transaction: { run: (work) => work(undefined) }, outbox: { store: {} as never } },
  ])("refuses an app that brings its own transaction", (options) => {
    const shop = app({ contexts: {}, ...options });

    expect(() => room(shop)).toThrow("A room has its own transaction");
  });

  it.each([0, 1.5, -1])("refuses deleteAfterIdleMs: %s", (deleteAfterIdleMs) => {
    expect(() => room(app({ contexts: {} }), { deleteAfterIdleMs })).toThrow("positive integer");
  });
});

describe("currentRoom", () => {
  it("explains where it works", () => {
    expect(() => currentRoom()).toThrow("only works while a room() runs");
  });
});
