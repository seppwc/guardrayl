type WithMethods<Returned, Marker, Instance> = Returned extends Marker ? Instance : Returned;

/**
 * What a caller gets from a method, whose own types do not know its methods yet. Puts `Instance` in
 * the place of each `Marker`, also in an object or array around it, such as `{ player, lost }`.
 */
export type MethodResult<Returned, Marker, Instance> = Returned extends Marker
  ? Instance
  : [Extract<Returned[keyof Returned], Marker>] extends [never]
    ? Returned
    : { [K in keyof Returned]: WithMethods<Returned[K], Marker, Instance> };
