import { registerEntityDraft } from "./draft";

/** Runs a method on the entity. Returns what the method returned, and the entity after it. */
export type RunEntityMethod<Entity extends object> = (
  entity: Entity,
  methodName: string,
  args: unknown[],
) => { readonly returned: unknown; readonly entity: Entity };

/** Creates an object that looks like `entity`, and that its own methods change in place. */
export function createEntityDraft<Entity extends object>(
  entity: Entity,
  methodNames: readonly string[],
  runMethod: RunEntityMethod<Entity>,
): object {
  let current = entity;
  const draft = {};

  function showFields(): void {
    for (const fieldName of Object.keys(current)) {
      if (!Object.hasOwn(draft, fieldName)) {
        Object.defineProperty(draft, fieldName, {
          enumerable: true,
          get: () => current[fieldName as keyof Entity],
        });
      }
    }
  }

  showFields();
  for (const methodName of methodNames) {
    Object.defineProperty(draft, methodName, {
      value: (...args: unknown[]) => {
        const { returned, entity: next } = runMethod(current, methodName, args);
        current = next;
        showFields();
        return returned;
      },
    });
  }
  registerEntityDraft(draft, () => current);
  return draft;
}
