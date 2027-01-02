import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadDomain } from "./domain-loader";

describe("loadDomain", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "guardrayl-domain-"));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it("finds definitions in domain/, access/ and src/shared/", async () => {
    await writeSource("contexts/order-management/domain/order/order.mjs", [
      'export const Order = { kind: "aggregate", examples: {} };',
      "export const MAX_LINES = 5;",
    ]);
    await writeSource("contexts/order-management/access/can-view.mjs", [
      'export const canView = { kind: "guard", check() {}, examples: [] };',
    ]);
    await writeSource("shared/money.mjs", [
      'export const Money = { kind: "value", examples: {} };',
    ]);

    const definitions = await loadDomain(root);

    expect(Object.keys(definitions)).toEqual([
      "orderManagement.canView",
      "orderManagement.Order",
      "shared.Money",
    ]);
  });

  it("does not import tests, or files of other folders", async () => {
    await writeSource("contexts/ordering/domain/order.test.mjs", ['throw new Error("imported");']);
    await writeSource("contexts/ordering/adapters/orders.mjs", ['throw new Error("imported");']);

    expect(await loadDomain(root)).toEqual({});
  });

  it("lists a definition once, and keeps two with the same name apart", async () => {
    await writeSource("contexts/ordering/domain/a.mjs", [
      'export const Limit = { kind: "strategy", examples: [] };',
    ]);
    await writeSource("contexts/ordering/domain/b.mjs", ['export * from "./a.mjs";']);
    await writeSource("contexts/ordering/domain/c.mjs", [
      'export const Limit = { kind: "strategy", examples: [] };',
    ]);

    expect(Object.keys(await loadDomain(root))).toEqual([
      "ordering.Limit",
      "ordering.Limit (src/contexts/ordering/domain/c.mjs)",
    ]);
  });

  async function writeSource(path: string, lines: readonly string[]): Promise<void> {
    const filePath = join(root, "src", path);
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, lines.join("\n"), "utf8");
  }
});
