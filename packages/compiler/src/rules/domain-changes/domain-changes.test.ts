import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { adapterDecisionsRule, checkProject, domainStateRule } from "../../index";

const CORE_ENTRY = resolve(__dirname, "../../../../core/src/index.ts");
const ORDER = `
  import { aggregate, t } from "guardrayl";
  export const Order = aggregate("Order", {
    state: t.object({ id: t.string(), isPlaced: t.boolean() }),
    errors: {},
    derived: { isOpen: ({ state }) => !state.isPlaced },
    actions: { place: ({ state }) => ({ ...state, isPlaced: true }) },
  });
`;
const GAME = `
  class Player {
    points = 0;
    earn() { this.points += 1; }
  }
  export class Game {
    private readonly players = [new Player()];
    private round = 0;
    static restore() { return new Game(); }
    start() { this.round++; }
    press() { this.players[0]?.earn(); }
    finish() { this.close(); }
    close() { this.round = 0; this.finish(); }
    viewFor() { return { round: this.round, isOver: this.isOver() }; }
    isOver() { return this.round === 3; }
  }
`;

describe("adapter-decisions", () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("warns until 1.0.0 about an adapter that runs an action", () => {
    const diagnostics = checkAdapter('Order.rehydrate({ id: "1", isPlaced: false }, 1).place();');

    expect(diagnostics).toEqual([
      expect.objectContaining({
        rule: "adapter-decisions",
        failsFrom: "1.0.0",
        message:
          'Order.rehydrate({ id: "1", isPlaced: false }, 1).place() changes the domain in an adapter, which no example runs.',
      }),
    ]);
  });

  it.each([
    ["assigns to a field", "start"],
    ["calls a method of another object that does", "press"],
    ["calls a method of its own that does", "finish"],
  ])("warns about a method of a domain class that %s", (_name, method) => {
    expect(checkAdapter(`const game = Game.restore(); game.${method}();`)).toHaveLength(1);
  });

  it.each([
    ["restores an aggregate", 'Order.rehydrate({ id: "1", isPlaced: true }, 1);'],
    ["asks an aggregate", 'Order.rehydrate({ id: "1", isPlaced: true }, 1).isOpen();'],
    ["reads from a domain class", "Game.restore().viewFor();"],
    [
      "changes an object of its own",
      "class Cache { size = 0; grow() { this.size += 1; } } new Cache().grow();",
    ],
  ])("accepts an adapter that %s", (_name, source) => {
    expect(checkAdapter(source)).toEqual([]);
  });

  it("allows a domain class to change itself outside of adapters", () => {
    const diagnostics = check({
      "domain/play.ts": 'import { Game } from "./game.ts";\nnew Game().start();',
    });

    expect(diagnostics).toEqual([]);
  });

  it.each([
    ["let", "let count = 0;\nexport const next = () => ++count;", '"count" can change'],
    ["var", "export var count = 0;", '"count" can change'],
    ["a static field", "export class Game { static count = 0; }", '"Game.count" can change'],
  ])("domain-state warns until 1.0.0 about %s", (_name, source, message) => {
    const diagnostics = check({ "domain/count.ts": source });

    expect(diagnostics).toEqual([
      expect.objectContaining({
        rule: "domain-state",
        failsFrom: "1.0.0",
        message: expect.stringContaining(message),
      }),
    ]);
  });

  it.each([
    [
      "constants",
      "domain/count.ts",
      "export const MOST = 3;\nexport class Game { static readonly MOST = 3; }",
    ],
    [
      "variables in a function",
      "domain/count.ts",
      "export function count() { let n = 0; n += 1; return n; }",
    ],
    [
      "variables of an adapter",
      "adapters/cache.ts",
      "let size = 0;\nexport const grow = () => ++size;",
    ],
  ])("domain-state accepts %s", (_name, path, source) => {
    expect(check({ [path]: source })).toEqual([]);
  });

  function checkAdapter(source: string) {
    return check({
      "adapters/orders.adapter.ts": `import { Game } from "../domain/game.ts";\nimport { Order } from "../domain/order.ts";\nexport const used = [Game, Order];\n${source}`,
    });
  }

  function check(files: Readonly<Record<string, string>>) {
    const projectDir = mkdtempSync(join(tmpdir(), "guardrayl-domain-changes-"));
    tempDirs.push(projectDir);
    const compilerOptions = {
      module: "ESNext",
      moduleResolution: "Bundler",
      allowImportingTsExtensions: true,
      moduleDetection: "force",
      noEmit: true,
      strict: true,
      types: [],
      paths: { guardrayl: [CORE_ENTRY] },
    };
    const project = {
      "tsconfig.json": JSON.stringify({ compilerOptions, include: ["src"] }),
      "src/contexts/shop/domain/order.ts": ORDER,
      "src/contexts/shop/domain/game.ts": GAME,
      ...Object.fromEntries(
        Object.entries(files).map(([path, content]) => [`src/contexts/shop/${path}`, content]),
      ),
    };
    for (const [path, content] of Object.entries(project)) {
      mkdirSync(dirname(join(projectDir, path)), { recursive: true });
      writeFileSync(join(projectDir, path), content);
    }
    return checkProject(projectDir, {
      rules: [adapterDecisionsRule, domainStateRule],
      typeCheck: false,
    });
  }
});
