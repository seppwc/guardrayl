import { OperationExecutor } from "../application/operations/operation-executor";
import { resolveDefinitions, type LoadedContexts } from "../node/context-loader";
import { app as defineApp, type App } from "./app";
import { connectApp } from "./connect-app";
import { addPackages } from "./context-packages/add-packages";
import { createEventDelivery } from "./event-delivery";

export interface ConnectedOperations {
  /** Keyed by `<context>.<name>`, in camelCase. */
  readonly operations: LoadedContexts["operations"];
  readonly executor: OperationExecutor;
}

/**
 * Loads an app to run its operations without HTTP, for runtimes that bring their own
 * connections. The `actor` of each call is who it says, because `authenticate` and `session`
 * are left to the runtime. It never runs an outbox relay.
 */
export async function connectOperations<TView = unknown>(
  definedApp: App<TView>,
): Promise<ConnectedOperations> {
  const contexts = await addPackages(await resolveDefinitions(definedApp), definedApp.packages);
  const connectedApp = await connectApp(definedApp, contexts);
  const app = connectedApp.outbox
    ? defineApp({ ...connectedApp, outbox: { ...connectedApp.outbox, relay: false } })
    : connectedApp;
  const { eventDispatcher, eventRecorder } = createEventDelivery(contexts, app);
  const { operations } = contexts;
  const { adapters, transaction, idempotency, onActivity, tracing, onError } = app;
  const executor = new OperationExecutor({
    operations,
    adapters,
    transaction,
    eventDispatcher,
    eventRecorder,
    idempotency,
    onActivity,
    tracing,
    onError,
  });
  return { operations, executor };
}
