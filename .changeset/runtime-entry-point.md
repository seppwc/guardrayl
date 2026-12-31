---
"@guardrayl/core": minor
"@guardrayl/cli": minor
"@guardrayl/explorer": minor
"@guardrayl/mongo": minor
"@guardrayl/opentelemetry": minor
"@guardrayl/postgres": minor
"@guardrayl/swagger": minor
---

**Breaking:** what runs an app moved from `@guardrayl/core` to `@guardrayl/core/runtime`: `OperationExecutor`, `PageExecutor`, `UnitOfWork`, `RepositoryConflictError`, `SubscriberDispatcher`, `OutboxRelay`, `OutboxRecorder`, `DeliveryAbandonedError`, `connectContracts()`, `loadContexts()`, `loadAdapters()`, `loadPages()`, `buildOpenApiDocument()`, the interfaces `OutboxStore`, `SagaStore`, and `IdempotencyStore`, and the types that belong to them, such as `Tracing`. Change only the import. What you write an app with stays in `@guardrayl/core`.
