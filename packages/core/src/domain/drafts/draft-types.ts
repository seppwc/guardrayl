declare const ENTITY_DRAFT: unique symbol;
declare const DRAFT: unique symbol;

/** Tells `Draft` what an entity looks like in a draft. Exists only in types. */
export interface EntityDraftType<EntityDraft> {
  readonly [ENTITY_DRAFT]?: EntityDraft;
}

/** Keeps an entity from being passed where a draft of it is needed. Exists only in types. */
export interface DraftBrand {
  readonly [DRAFT]: true;
}

type NotAnObject = string | number | boolean | null | undefined | Date;

/** Data never has functions, so an object that does is a value object. */
type MethodNames<T> = {
  [K in keyof T]-?: T[K] extends (...args: never[]) => unknown ? K : never;
}[keyof T];

type DraftOfObject<T> = typeof ENTITY_DRAFT extends keyof T
  ? NonNullable<T[typeof ENTITY_DRAFT]>
  : [MethodNames<T>] extends [never]
    ? { -readonly [K in keyof T]: Draft<T[K]> }
    : T;

/**
 * A copy of `T` that code may change. Assign to its fields, and call the methods of its entities,
 * which then change in place. A value object in it stays immutable: assign another one.
 */
export type Draft<T> = T extends NotAnObject
  ? T
  : T extends readonly (infer Item)[]
    ? Draft<Item>[]
    : DraftOfObject<T>;
