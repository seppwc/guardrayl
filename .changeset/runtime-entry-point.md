---
"@onacea/core": minor
"@onacea/cli": minor
"@onacea/explorer": minor
"@onacea/mongo": minor
"@onacea/opentelemetry": minor
"@onacea/postgres": minor
"@onacea/swagger": minor
---

**Breaking:** what runs an app moved from `@onacea/core` to `@onacea/core/runtime`: `OperationExecutor`, `PageExecutor`, `UnitOfWork`, `RepositoryConflictError`, `SubscriberDispatcher`, `OutboxRelay`, `OutboxRecorder`, `DeliveryAbandonedError`, `connectContracts()`, `loadContexts()`, `loadAdapters()`, `loadPages()`, `buildOpenApiDocument()`, the interfaces `OutboxStore`, `SagaStore`, and `IdempotencyStore`, and the types that belong to them, such as `Tracing`. Change only the import. What you write an app with stays in `@onacea/core`.
