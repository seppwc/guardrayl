/** An object that creates its properties when they are read. */
export function lazyObject(createProperty: (name: string) => unknown): object {
  return new Proxy(
    {},
    {
      // Without "then", awaiting the object does not mistake it for a promise.
      get: (_target, name) =>
        typeof name === "string" && name !== "then" ? createProperty(name) : undefined,
    },
  );
}
