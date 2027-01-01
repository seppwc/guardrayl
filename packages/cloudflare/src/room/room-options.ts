import type { Actor } from "guardrayl";

/** Commands that run as the person who came or went. Their input is `{ roomId }`. */
export interface PresenceCommands {
  /** Runs when somebody opens their first connection, such as `game.markHere`. */
  readonly joined?: string;
  /** Runs when somebody closes their last connection, such as `game.markAway`. */
  readonly left?: string;
}

export interface RoomOptions {
  /**
   * SQL that creates the tables of a room. Each entry runs once in each room, in order.
   * Add new ones at the end, and never change one that is deployed.
   */
  readonly migrations?: readonly string[];
  /** Who runs the commands of timers. Give it a role that `authenticate` never returns. */
  readonly timerActor?: Actor;
  readonly presence?: PresenceCommands;
  /**
   * Deletes the room and all its data when nobody has connected or sent a command for this
   * long. By default, a room is kept forever.
   */
  readonly deleteAfterIdleMs?: number;
}

export function assertRoomOptions({ deleteAfterIdleMs }: RoomOptions): void {
  if (
    deleteAfterIdleMs !== undefined &&
    (!Number.isInteger(deleteAfterIdleMs) || deleteAfterIdleMs < 1)
  ) {
    throw new Error("Room option deleteAfterIdleMs must be a positive integer.");
  }
}
