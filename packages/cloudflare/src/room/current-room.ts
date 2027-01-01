import { AsyncLocalStorage } from "node:async_hooks";
import type { RoomTimers } from "../storage/timers";

/** What adapters can use of the room that they work for. */
export interface CurrentRoom {
  /** The last part of its URL, `/rooms/<id>`. */
  readonly id: string;
  /** The SQLite database of this room. No other room can read it. */
  readonly sql: SqlStorage;
  readonly timers: RoomTimers;
}

const rooms = new AsyncLocalStorage<CurrentRoom>();

export function runInRoom<T>(room: CurrentRoom, work: () => Promise<T>): Promise<T> {
  return rooms.run(room, work);
}

/** Returns the room that an adapter works for. Call it in the methods of the adapter. */
export function currentRoom(): CurrentRoom {
  const room = rooms.getStore();
  if (!room) {
    throw new Error("currentRoom() only works while a room() runs an operation or a subscriber.");
  }
  return room;
}
