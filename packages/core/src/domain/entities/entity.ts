import {
  t,
  type Infer,
  type PlainData,
  type Schema,
  type ValidationIssue,
  type ValidationResult,
} from "../../schema/t";
import type { TypeIr } from "../../schema/type-ir";
import { registerEntity } from "../drafts/draft";
import type { DraftBrand, EntityDraftType } from "../drafts/draft-types";
import { createEntityDraft } from "../drafts/entity-draft";
import {
  assertMethods,
  buildValueDefinition,
  type ValueDefinition,
  type ValueMethodFn,
} from "../values/value";

export class EntityValidationError extends Error {
  readonly entityName: string;
  readonly issues: readonly ValidationIssue[];

  constructor(entityName: string, issues: readonly ValidationIssue[]) {
    const summary = issues.map((issue) => issue.message).join("; ");
    super(`Invalid ${entityName}: ${summary}`);
    this.name = "EntityValidationError";
    this.entityName = entityName;
    this.issues = issues;
  }
}

/** Every entity has an identity, which stays the same when its other data changes. */
export interface EntityState {
  readonly id: string;
}

/** Exists only in types: what `update()` returns inside a method, before the methods are known. */
export interface UpdatedEntity {
  readonly __updatedEntity: true;
}

export interface EntityMethodContext<T extends EntityState> {
  readonly entity: Readonly<T>;
  /** Returns the same entity with other data. It is validated, and keeps its `id`. */
  update(changes: Partial<Omit<PlainData<T>, "id">>): UpdatedEntity;
}

export type EntityMethodFn<T extends EntityState, Args extends unknown[] = unknown[]> = (
  ctx: EntityMethodContext<T>,
  ...args: Args
) => unknown;

type EntityMethods<T extends EntityState> = Record<string, EntityMethodFn<T, never[]>>;
type NoMethods = Record<never, never>;

type BoundEntityMethod<T extends EntityState, Methods, Fn> = Fn extends (
  ctx: EntityMethodContext<T>,
  ...args: infer Args
) => infer R
  ? (...args: Args) => R extends UpdatedEntity ? EntityInstance<T, Methods> : R
  : never;

type DraftEntityMethod<T extends EntityState, Fn> = Fn extends (
  ctx: EntityMethodContext<T>,
  ...args: infer Args
) => infer R
  ? (...args: Args) => R extends UpdatedEntity ? void : R
  : never;

/** An entity in a draft. Its methods change it, instead of returning another one. */
export type DraftEntity<T extends EntityState, Methods = NoMethods> = Readonly<T> & {
  readonly [K in keyof Methods]: DraftEntityMethod<T, Methods[K]>;
} & DraftBrand;

/** Immutable data with an `id`, and the methods of its definition. */
export type EntityInstance<T extends EntityState, Methods = NoMethods> = Readonly<T> & {
  readonly [K in keyof Methods]: BoundEntityMethod<T, Methods, Methods[K]>;
} & EntityDraftType<DraftEntity<T, Methods>>;

export interface EntityDefinition<Name extends string, T extends EntityState, Methods = NoMethods>
  extends Schema<EntityInstance<T, Methods>> {
  readonly name: Name;
  readonly schema: Schema<T>;
  /** Accepts an array of these entities in which every `id` is different. */
  readonly list: Schema<EntityInstance<T, Methods>[]>;
  create(input: PlainData<T>): EntityInstance<T, Methods>;
  refine(
    predicate: (entity: Readonly<T>) => boolean,
    message: string,
    path?: readonly (string | number)[],
  ): EntityDefinition<Name, T, Methods>;
  find(
    entities: readonly DraftEntity<T, Methods>[],
    id: T["id"],
  ): DraftEntity<T, Methods> | undefined;
  find(
    entities: readonly EntityInstance<T, Methods>[],
    id: T["id"],
  ): EntityInstance<T, Methods> | undefined;
  /** Returns a new array with `entity` in the place of the one that has its `id`. */
  replace(
    entities: readonly EntityInstance<T, Methods>[],
    entity: EntityInstance<T, Methods>,
  ): EntityInstance<T, Methods>[];
  /** Returns a new array without the entity that has this `id`. */
  remove(
    entities: readonly EntityInstance<T, Methods>[],
    id: T["id"],
  ): EntityInstance<T, Methods>[];
}

function findDuplicateIds(entities: readonly EntityState[]): ValidationIssue[] {
  const seenIds = new Set<string>();
  return entities.flatMap(({ id }, index) => {
    if (seenIds.has(id)) {
      return [{ path: [index, "id"], code: "duplicate_id", message: `Duplicate id "${id}"` }];
    }
    seenIds.add(id);
    return [];
  });
}

function createListSchema<Instance extends EntityState>(
  entitySchema: Schema<Instance>,
): Schema<Instance[]> {
  const arraySchema = t.array(entitySchema) as Schema<Instance[]>;
  return {
    parse(input: unknown): ValidationResult<Instance[]> {
      const parsed = arraySchema.parse(input);
      if (!parsed.ok) {
        return parsed;
      }
      const issues = findDuplicateIds(parsed.value);
      return issues.length > 0 ? { ok: false, issues } : parsed;
    },
    toIr: (): TypeIr => arraySchema.toIr(),
  };
}

interface EntityRefinement<T> {
  readonly predicate: (entity: Readonly<T>) => boolean;
  readonly message: string;
  readonly path?: readonly (string | number)[];
}

/**
 * An entity is a value that keeps its `id`, so this validates it and binds its methods like one.
 * It has no `equals()`, because entities are the same when their `id` is.
 */
function buildEntityDefinition<
  Name extends string,
  T extends EntityState,
  Methods extends EntityMethods<T>,
>(
  name: Name,
  schema: Schema<T>,
  methods: Methods,
  refinements: readonly EntityRefinement<T>[],
): EntityDefinition<Name, T, Methods> {
  type Instance = EntityInstance<T, Methods>;

  /** Runs a method, and keeps track of the entity that `update()` made. */
  function runMethod(
    current: Readonly<T>,
    methodName: string,
    args: unknown[],
  ): { returned: unknown; updated: Instance | null } {
    let updated: Instance | null = null;
    const method = methods[methodName] as EntityMethodFn<T>;
    const returned = method(
      {
        entity: current,
        update: (changes) => {
          updated = create({
            ...current,
            ...changes,
            id: current.id,
          } as unknown as PlainData<T>);
          return updated as unknown as UpdatedEntity;
        },
      },
      ...args,
    );
    return { returned, updated };
  }

  function toValueMethod(methodName: string): ValueMethodFn<T> {
    return ({ value: current }, ...args) => {
      const { returned, updated } = runMethod(current, methodName, args);
      if (updated !== null && (typeof returned !== "object" || returned === null)) {
        throw new Error(
          `${name}.${methodName}() would lose its change, because it does not return the updated entity. Call it on a draft.`,
        );
      }
      return returned;
    };
  }

  const methodNames = Object.keys(methods);

  function startDraft(entity: Instance): object {
    return createEntityDraft(entity, methodNames, (current, methodName, args) => {
      const { returned, updated } = runMethod(current, methodName, args);
      const isUpdate = updated !== null && returned === updated;
      return { returned: isUpdate ? undefined : returned, entity: updated ?? current };
    });
  }

  const valueMethods = Object.fromEntries(
    methodNames.map((methodName) => [methodName, toValueMethod(methodName)]),
  );
  const data = refinements.reduce(
    (definition, { predicate, message, path }) => definition.refine(predicate, message, path),
    buildValueDefinition(name, schema, valueMethods) as ValueDefinition<Name, T, typeof valueMethods>,
  );

  function parse(input: unknown): ValidationResult<Instance> {
    const parsed = data.parse(input) as unknown as ValidationResult<Instance>;
    if (parsed.ok) {
      registerEntity(parsed.value, () => startDraft(parsed.value));
    }
    return parsed;
  }

  function create(input: PlainData<T>): Instance {
    const parsed = parse(input);
    if (!parsed.ok) {
      throw new EntityValidationError(name, parsed.issues);
    }
    return parsed.value;
  }

  function find<Item extends EntityState>(entities: readonly Item[], id: string): Item | undefined {
    return entities.find((entity) => entity.id === id);
  }

  function assertListed(entities: readonly Instance[], id: string): void {
    if (!find(entities, id)) {
      throw new Error(`There is no ${name} with id "${id}" in the list.`);
    }
  }

  return {
    name,
    schema,
    list: createListSchema<Instance>({ parse, toIr: () => schema.toIr() }),
    parse,
    toIr: () => schema.toIr(),
    create,
    refine: (predicate, message, path) =>
      buildEntityDefinition(name, schema, methods, [...refinements, { predicate, message, path }]),
    find,
    replace(entities, replacement) {
      assertListed(entities, replacement.id);
      return entities.map((entity) => (entity.id === replacement.id ? replacement : entity));
    },
    remove(entities, id) {
      assertListed(entities, id);
      return entities.filter((entity) => entity.id !== id);
    },
  };
}

/**
 * Defines something with its own identity inside an aggregate, such as a line of
 * an order. Use `OrderLine.list` as a field of the aggregate, whose actions are
 * the only way to change it from outside.
 */
export function entity<const Name extends string, S extends Schema<EntityState>>(
  name: Name,
  schema: S,
): EntityDefinition<Name, Infer<S>>;
export function entity<
  const Name extends string,
  S extends Schema<EntityState>,
  Methods extends EntityMethods<Infer<S>>,
>(name: Name, schema: S, methods: Methods): EntityDefinition<Name, Infer<S>, Methods>;
export function entity<
  const Name extends string,
  S extends Schema<EntityState>,
  Methods extends EntityMethods<Infer<S>>,
>(name: Name, schema: S, methods?: Methods): EntityDefinition<Name, Infer<S>, Methods> {
  const resolvedMethods = (methods ?? {}) as Methods;
  assertMethods(`Entity "${name}"`, schema, Object.keys(resolvedMethods));
  return buildEntityDefinition(
    name,
    schema as unknown as Schema<Infer<S>>,
    resolvedMethods,
    [],
  );
}
