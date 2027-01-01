const ROOM_PATH = /^\/rooms\/([\w-]{1,128})$/;

/** Returns the ID in `/rooms/<id>`, or `null` for another URL. */
export function roomIdOf(url: string): string | null {
  return ROOM_PATH.exec(new URL(url).pathname)?.[1] ?? null;
}
