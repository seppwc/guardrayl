# Changelog

## v0.2.0 (2027-01-01)

### Features

- Run apps on Cloudflare Workers, and live rooms, such as games or shared documents, on Durable Objects.

  - Adds `@guardrayl/cloudflare`. `worker(app)` serves an app, or part of it, from a Worker, with its pages, sessions, and public files.
  - `room(app)` in the same package runs an app in a Durable Object for each room. Clients call operations over a WebSocket, and watch queries, which the room runs again for each person after every change. Timers run commands later, and `presence` tells the app who comes and goes.
  - Adds `connectOperations(app)` and `authenticateWithSession(session)` to `guardrayl/runtime`, for packages that run operations without HTTP.

- Connect to live rooms from a browser.

  - Adds `createRoomClient<Api>({ url, authorization })` to `@guardrayl/rpc-client`. It calls operations and watches queries of a `room()`, and comes back by itself after a lost connection.
  - `guardrayl rpc-types --file openapi.json` reads what `guardrayl openapi` printed, for an app that does not serve `/openapi.json`.

## v0.1.0 (2027-01-01)

### Features

- The first release of Guardrayl, a Node.js backend framework with strict boundaries, explicit capabilities, and compile-time checks. It needs Node.js 22.18 or later, and TypeScript 5.9 or 6.

  **Domain**

  - Aggregates with actions that you call on the instance, such as `order.place()`, and `derived` functions that answer questions about their state.
  - Value objects with methods, `equals()`, and named errors.
  - Entities, factories, and strategies, with `entity()`, `factory()`, and `strategy()`.
  - Schemas with `t`, for state, input, output, errors, and events.

  **Operations**

  - Commands and queries that state who may call them, and that are served at a URL taken from their file name.
  - Examples that run as tests, in memory, for operations, pages, subscribers, and sagas.
  - Ports and adapters. `app()` finds the adapters in `adapters/<name>.adapter.ts`, and gives them the transaction, request ID, and abort signal.
  - Roles that contexts share, and guards that decide about one resource.
  - `sunset` dates for operations that will be removed.

  **Contexts**

  - Contracts, with which a context offers its queries and events to others.
  - Context packages, to share a context with other apps.
  - Helpers for every context in `src/shared/`, and the import aliases `@/` and `~/`.

  **Events and sagas**

  - Subscribers that react to events, and an outbox that delivers them reliably, with retries.
  - Sagas for processes of several steps, which are undone if one fails. Steps can wait for events.

  **HTTP**

  - Pages and forms, with cookie sessions, CSRF protection, and error pages.
  - Security headers, CORS, rate limits, and idempotency keys.
  - Health checks, and a shutdown with a time limit.
  - An OpenAPI 3.1 document, with a page to read and call operations from `@guardrayl/explorer` or `@guardrayl/swagger`.
  - A typed client, with `@guardrayl/rpc-client` and `guardrayl rpc-types`.
  - Authentication with JSON Web Tokens, with `@guardrayl/jwt`.

  **Databases, hosting, and monitoring**

  - Transactions, outbox, idempotency keys, and saga store for PostgreSQL and MongoDB, with `@guardrayl/postgres` and `@guardrayl/mongo`.
  - AWS Lambda and Google Cloud Functions, with `@guardrayl/lambda` and `@guardrayl/cloud-function`.
  - Traces and metrics, with `@guardrayl/opentelemetry`.

  **Tools**

  - `guardrayl check` enforces the architecture, suggests a fix for each problem, and runs the examples. It has `--watch` and `--json`, and you can configure its rules.
  - Rules for your team, with `guardrayl/rules` and `guardrayl new rule`.
  - `guardrayl new` creates apps and every kind of definition.
  - `guardrayl dev` runs the app and checks it as you work, and `guardrayl build` compiles it.
  - `guardrayl mcp` lets coding agents check their work, list operations, and create files.
  - `@guardrayl/typescript-plugin` shows the problems of `guardrayl check` in your editor.

