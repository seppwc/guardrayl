import { isValueInstance } from "../values/value";
import type { Draft } from "./draft-types";

/** How to make a draft of an entity. Each entity registers this when it is created. */
type StartDraft = () => object;

const startDraftByEntity = new WeakMap<object, StartDraft>();
/** Returns the entity as it is now, after the changes to its draft. */
const readEntityByDraft = new WeakMap<object, () => object>();

export function registerEntity(entity: object, startDraft: StartDraft): void {
  startDraftByEntity.set(entity, startDraft);
}

export function registerEntityDraft(draft: object, readEntity: () => object): void {
  readEntityByDraft.set(draft, readEntity);
}

function mapObject(data: object, convert: (field: unknown) => unknown): object {
  return Object.fromEntries(
    Object.entries(data).map(([fieldName, field]) => [fieldName, convert(field)]),
  );
}

function copyToDraft(data: unknown): unknown {
  if (typeof data !== "object" || data === null) {
    return data;
  }
  if (data instanceof Date) {
    return new Date(data);
  }
  if (Array.isArray(data)) {
    return data.map(copyToDraft);
  }
  const startDraft = startDraftByEntity.get(data);
  if (startDraft) {
    return startDraft();
  }
  return isValueInstance(data) ? data : mapObject(data, copyToDraft);
}

function copyFromDraft(data: unknown): unknown {
  if (typeof data !== "object" || data === null || data instanceof Date) {
    return data;
  }
  if (Array.isArray(data)) {
    return data.map(copyFromDraft);
  }
  const readEntity = readEntityByDraft.get(data);
  if (readEntity) {
    return readEntity();
  }
  return isValueInstance(data) ? data : mapObject(data, copyFromDraft);
}

/** Copies validated data into a draft. Changes to the draft do not reach the data. */
export function startDraft<T>(data: T): Draft<T> {
  return copyToDraft(data) as Draft<T>;
}

/** Copies a draft back into data, which still has to be validated. */
export function finishDraft(draft: unknown): unknown {
  return copyFromDraft(draft);
}
