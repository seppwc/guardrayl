export interface RoomTimer {
  /** The command to run, such as `game.endRound`. It runs as the `timerActor` of the room. */
  readonly operation: string;
  readonly input: unknown;
  readonly at: Date;
}

/**
 * Runs commands later, also when nobody is connected. A command can run twice, so it must
 * check whether there is still something to do.
 */
export interface RoomTimers {
  /** Replaces the timer with the same name. In a command, it is only set if the command succeeds. */
  set(name: string, timer: RoomTimer): void;
  /** Does nothing if there is no such timer. */
  cancel(name: string): void;
}

export interface DueTimer {
  /** Changes when the timer is set again. */
  readonly id: number;
  readonly name: string;
  readonly operation: string;
  readonly input: unknown;
  /** How often it has failed. */
  readonly failures: number;
}

type TimerRow = {
  id: number;
  name: string;
  operation: string;
  input: string;
  failures: number;
};

export class StoredTimers implements RoomTimers {
  private readonly sql: SqlStorage;
  private readonly assertCanRun: (operation: string) => void;

  /** `assertCanRun` throws if a timer cannot run an operation. */
  constructor(sql: SqlStorage, assertCanRun: (operation: string) => void) {
    this.sql = sql;
    this.assertCanRun = assertCanRun;
  }

  createTable(): void {
    this.sql.exec(`CREATE TABLE IF NOT EXISTS guardrayl_timers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      operation TEXT NOT NULL,
      input TEXT NOT NULL,
      due_at INTEGER NOT NULL,
      failures INTEGER NOT NULL DEFAULT 0
    )`);
  }

  set(name: string, { operation, input, at }: RoomTimer): void {
    this.assertCanRun(operation);
    if (Number.isNaN(at.getTime())) {
      throw new Error(`Timer "${name}" has an invalid date.`);
    }
    this.sql.exec(
      "INSERT OR REPLACE INTO guardrayl_timers (name, operation, input, due_at) VALUES (?, ?, ?, ?)",
      name,
      operation,
      JSON.stringify(input ?? {}),
      at.getTime(),
    );
  }

  cancel(name: string): void {
    this.sql.exec("DELETE FROM guardrayl_timers WHERE name = ?", name);
  }

  /** When the next timer is due, in milliseconds, or `null` if there is none. */
  nextDueAt(): number | null {
    return this.sql
      .exec<{ next: number | null }>("SELECT MIN(due_at) AS next FROM guardrayl_timers")
      .one().next;
  }

  findDue(now: number): DueTimer[] {
    return this.sql
      .exec<TimerRow>(
        "SELECT id, name, operation, input, failures FROM guardrayl_timers WHERE due_at <= ? ORDER BY due_at, id",
        now,
      )
      .toArray()
      .map((row) => ({ ...row, input: JSON.parse(row.input) as unknown }));
  }

  /** Keeps a timer that was set again under the same name, because that one has another ID. */
  remove({ id }: DueTimer): void {
    this.sql.exec("DELETE FROM guardrayl_timers WHERE id = ?", id);
  }

  retry({ id }: DueTimer, at: number): void {
    this.sql.exec(
      "UPDATE guardrayl_timers SET due_at = ?, failures = failures + 1 WHERE id = ?",
      at,
      id,
    );
  }
}
