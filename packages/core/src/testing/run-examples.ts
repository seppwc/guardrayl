import { isGuard, type GuardDefinition } from "../application/access/guard";
import {
  isOperation,
  type ExampleExpect,
  type OperationDefinition,
} from "../application/operations/operation";
import { OperationExecutor } from "../application/operations/operation-executor";
import type { OperationOutcome } from "../application/outcome";
import {
  isPage,
  type PageDefinition,
  type PageExampleExpect,
  type Renderer,
  type TemplateRenderer,
} from "../application/pages/page";
import { PageExecutor, type PageOutcome } from "../application/pages/page-executor";
import { isSaga, type SagaDefinition } from "../application/sagas/saga";
import { isSubscriber, type SubscriberDefinition } from "../application/subscribers/subscriber";
import type { Schema } from "../schema/t";
import { fileTemplateLoader } from "../node/template-file";
import { HtmlTemplateRenderer } from "../template/html-renderer";
import { canSave, ExampleAdapters, type PortStubs, type RecordedSave } from "./example-adapters";
import { checkExpectedError, describeMismatch, formatValue } from "./mismatch";
import {
  groupDomainExamples,
  isDomainDefinition,
  type DomainDefinition,
} from "./domain-examples";
import { runGuardExample } from "./run-guard-example";
import { runSagaExample } from "./run-saga-example";
import { runSubscriberExample } from "./run-subscriber-example";

type AnyErrors = Record<string, Schema<unknown>>;
export type ExampleRunnable =
  | DomainDefinition
  | GuardDefinition
  | OperationDefinition
  | PageDefinition
  | SagaDefinition
  | SubscriberDefinition;

export interface RunExamplesOptions<TView = unknown> {
  readonly templateRenderer?: TemplateRenderer;
  readonly renderer?: Renderer<TView>;
}

export interface ExampleFailure {
  readonly operationName: string;
  readonly exampleName: string;
  readonly message: string;
}

export interface UncoveredError {
  readonly operationName: string;
  readonly error: string;
}

export interface RunExamplesResult {
  readonly ok: boolean;
  readonly total: number;
  readonly passed: number;
  readonly failed: number;
  readonly failures: readonly ExampleFailure[];
  /** Declared errors that no example expects. They do not affect `ok`. */
  readonly uncoveredErrors: readonly UncoveredError[];
  /**
   * The actions, factories, strategies and guards without an example, such as `ordering.Order.place`.
   * They do not affect `ok`.
   */
  readonly withoutExamples: readonly string[];
}

function checkOperationOutcome(
  operation: OperationDefinition,
  expected: ExampleExpect<unknown, AnyErrors>,
  outcome: OperationOutcome,
  recordedSave: RecordedSave | null,
): string | null {
  if ("error" in expected) {
    const mismatch = checkExpectedError(expected, outcome);
    const savedBeforeFailing = recordedSave !== null && expected.error !== "conflict";
    return (
      mismatch ??
      (savedBeforeFailing ? "saved an aggregate before failing; check failures first" : null)
    );
  }
  if (!outcome.ok) {
    return `expected output ${formatValue(expected.output)}, but got ${formatValue(outcome)}`;
  }
  if (canSave(operation.uses) && expected.saved === undefined) {
    return `must declare expect.saved: the saved state, or null; it saved ${formatValue(recordedSave?.state ?? null)}`;
  }
  return (
    describeMismatch("output", expected.output, outcome.data) ??
    describeMismatch("saved state", expected.saved ?? null, recordedSave?.state ?? null)
  );
}

function checkPageOutcome(
  expected: PageExampleExpect<unknown, AnyErrors>,
  outcome: PageOutcome,
): string | null {
  if ("error" in expected) {
    return checkExpectedError(expected, outcome);
  }
  if (!outcome.ok) {
    return `expected ${formatValue(expected)}, but got ${formatValue(outcome)}`;
  }
  if ("data" in expected) {
    return describeMismatch("data", expected.data, outcome.data);
  }
  return outcome.html.includes(expected.contains)
    ? null
    : `expected HTML to contain ${formatValue(expected.contains)}, but got ${formatValue(outcome.html)}`;
}

/** Runs one example and returns why it failed, or `null`. */
async function runExample<TView>(
  name: string,
  entry: OperationDefinition | PageDefinition,
  example: (OperationDefinition | PageDefinition)["examples"][number],
  options: RunExamplesOptions<TView>,
): Promise<string | null> {
  const fakes = new ExampleAdapters(
    isGuard(entry.access) ? [entry.uses, entry.access.uses] : [entry.uses],
    example.given as PortStubs | undefined,
  );
  const thrownErrors: unknown[] = [];
  const executorOptions = {
    adapters: fakes.adapters,
    onError: (error: unknown) => thrownErrors.push(error),
  };
  const call = { name, input: example.input, actor: example.actor ?? null };

  let mismatch: string | null;
  if (isPage(entry)) {
    const executor = new PageExecutor({
      ...executorOptions,
      pages: { [name]: entry },
      templateLoader: fileTemplateLoader,
      templateRenderer: options.templateRenderer ?? new HtmlTemplateRenderer(),
      renderer: options.renderer,
    });
    const expected = example.expect as PageExampleExpect<unknown, AnyErrors>;
    mismatch = checkPageOutcome(expected, await executor.execute(call));
  } else {
    // An internal query has no other caller than a contract, so the executor would not run it.
    const executable =
      entry.access === "internal" ? { ...entry, access: "public" as const } : entry;
    const executor = new OperationExecutor({ ...executorOptions, operations: { [name]: executable } });
    const expected = example.expect as ExampleExpect<unknown, AnyErrors>;
    const outcome = await executor.execute(call);
    mismatch = checkOperationOutcome(entry, expected, outcome, fakes.recordedSave);
  }

  const [thrown] = thrownErrors;
  return thrown === undefined
    ? mismatch
    : `threw: ${thrown instanceof Error ? thrown.message : String(thrown)}`;
}

interface ExampleRun {
  readonly exampleName: string;
  /** The error that the example expects, if it expects one. */
  readonly expectedError?: unknown;
  readonly run: () => Promise<string | null> | string | null;
}

/** A definition, or one method of it, with what it takes to run its examples. */
interface ExampleGroup {
  readonly name: string;
  readonly runs: readonly ExampleRun[];
}

interface RunnableExample {
  readonly name: string;
  readonly expect: object;
}

function toGroup<Example extends RunnableExample>(
  name: string,
  examples: readonly Example[],
  run: (example: Example) => Promise<string | null> | string | null,
): ExampleGroup {
  return {
    name,
    runs: examples.map((example) => ({
      exampleName: example.name,
      expectedError: "error" in example.expect ? example.expect.error : undefined,
      run: () => run(example),
    })),
  };
}

function groupExamples<TView>(
  name: string,
  entry: ExampleRunnable,
  options: RunExamplesOptions<TView>,
): readonly ExampleGroup[] {
  if (isDomainDefinition(entry)) {
    return groupDomainExamples(name, entry).map((group) =>
      toGroup(group.name, group.examples, (example) => group.check(example)),
    );
  }
  if (isGuard(entry)) {
    return [toGroup(name, entry.examples, (example) => runGuardExample(entry, example))];
  }
  if (isSaga(entry)) {
    return [toGroup(name, entry.examples, (example) => runSagaExample(name, entry, example))];
  }
  if (isSubscriber(entry)) {
    return [toGroup(name, entry.examples, (example) => runSubscriberExample(name, entry, example))];
  }
  const examples: readonly (typeof entry.examples)[number][] = entry.examples;
  return [toGroup(name, examples, (example) => runExample(name, entry, example, options))];
}

function getDeclaredErrors(entry: ExampleRunnable): readonly string[] {
  if (isOperation(entry)) {
    return Object.keys(entry.schema.errors);
  }
  const reportsErrors =
    isPage(entry) || isSaga(entry) || entry.kind === "aggregate" || entry.kind === "factory";
  return reportsErrors ? Object.keys(entry.errors) : [];
}

function findUncoveredErrors(
  operationName: string,
  entry: ExampleRunnable,
  groups: readonly ExampleGroup[],
): UncoveredError[] {
  const runs = groups.flatMap((group) => group.runs);
  if (runs.length === 0) {
    // `withoutExamples` already says so.
    return [];
  }
  const covered = new Set(runs.map(({ expectedError }) => expectedError));
  return getDeclaredErrors(entry)
    .filter((error) => !covered.has(error))
    .map((error) => ({ operationName, error }));
}

async function runSafely({ run }: ExampleRun): Promise<string | null> {
  try {
    return await run();
  } catch (error) {
    return `threw: ${error instanceof Error ? error.message : String(error)}`;
  }
}

/**
 * Runs the `examples` of definitions in memory, such as an operation or an aggregate, against the
 * port stubs in `given`. Repository saves succeed unless `given` stubs a conflict.
 */
export async function runExamples<TView = unknown>(
  entries: Readonly<Record<string, ExampleRunnable>>,
  options: RunExamplesOptions<TView> = {},
): Promise<RunExamplesResult> {
  let total = 0;
  const failures: ExampleFailure[] = [];
  const uncoveredErrors: UncoveredError[] = [];
  const withoutExamples: string[] = [];

  for (const [entryName, entry] of Object.entries(entries)) {
    const groups = groupExamples(entryName, entry, options);
    uncoveredErrors.push(...findUncoveredErrors(entryName, entry, groups));
    for (const { name, runs } of groups) {
      if (runs.length === 0 && !isSubscriber(entry)) {
        withoutExamples.push(name);
      }
      for (const exampleRun of runs) {
        total += 1;
        const { exampleName } = exampleRun;
        const problem = await runSafely(exampleRun);
        if (problem !== null) {
          failures.push({
            operationName: name,
            exampleName,
            message: `Example "${exampleName}" on "${name}" ${problem}.`,
          });
        }
      }
    }
  }

  return {
    ok: failures.length === 0,
    total,
    passed: total - failures.length,
    failed: failures.length,
    failures,
    uncoveredErrors,
    withoutExamples,
  };
}
