import type { TransactionPort } from "guardrayl";
import { PresentActors } from "./present-actors";
import { StoredTimers } from "./timers";

export interface RoomStorageOptions {
  readonly migrations?: readonly string[];
  readonly deleteAfterIdleMs?: number;
  readonly assertTimerCanRun: (operation: string) => void;
}

/** The tables of one room, and the one alarm that Cloudflare gives it. */
export class RoomStorage {
  readonly timers: StoredTimers;
  readonly presentActors: PresentActors;
  /** Sets the alarm in the same transaction, so that a timer is never saved without one. */
  readonly transaction: TransactionPort;
  private readonly storage: DurableObjectStorage;
  private readonly options: RoomStorageOptions;

  constructor(storage: DurableObjectStorage, options: RoomStorageOptions) {
    this.storage = storage;
    this.options = options;
    this.timers = new StoredTimers(storage.sql, options.assertTimerCanRun);
    this.presentActors = new PresentActors(storage.sql);
    this.transaction = {
      run: (work) =>
        storage.transaction(async () => {
          const result = await work(storage);
          await this.updateAlarm();
          return result;
        }),
    };
  }

  /** Creates the tables that are missing. */
  open(roomId: string, now: number): void {
    const { sql } = this.storage;
    this.storage.transactionSync(() => {
      sql.exec(`CREATE TABLE IF NOT EXISTS guardrayl_room (
        id TEXT PRIMARY KEY,
        last_active_at INTEGER NOT NULL,
        migrations INTEGER NOT NULL DEFAULT 0
      )`);
      sql.exec("INSERT OR IGNORE INTO guardrayl_room (id, last_active_at) VALUES (?, ?)", roomId, now);
      this.timers.createTable();
      this.presentActors.createTable();
      this.migrate();
    });
  }

  /** Returns `null` if the room does not exist yet, or was deleted. */
  findRoomId(): string | null {
    const { sql } = this.storage;
    const tables = sql
      .exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'guardrayl_room'")
      .toArray();
    return tables.length === 0
      ? null
      : sql.exec<{ id: string }>("SELECT id FROM guardrayl_room").one().id;
  }

  async markActive(now: number): Promise<void> {
    this.storage.sql.exec("UPDATE guardrayl_room SET last_active_at = ?", now);
    await this.updateAlarm();
  }

  /** When to delete the room if nothing happens, in milliseconds. */
  deletionAt(): number {
    const { deleteAfterIdleMs } = this.options;
    if (deleteAfterIdleMs === undefined) {
      return Infinity;
    }
    const { lastActiveAt } = this.storage.sql
      .exec<{ lastActiveAt: number }>("SELECT last_active_at AS lastActiveAt FROM guardrayl_room")
      .one();
    return lastActiveAt + deleteAfterIdleMs;
  }

  async updateAlarm(): Promise<void> {
    const next = Math.min(this.timers.nextDueAt() ?? Infinity, this.deletionAt());
    if (next === Infinity) {
      await this.storage.deleteAlarm();
    } else {
      await this.storage.setAlarm(next);
    }
  }

  async deleteEverything(): Promise<void> {
    await this.storage.deleteAlarm();
    await this.storage.deleteAll();
  }

  private migrate(): void {
    const { sql } = this.storage;
    const { migrations = [] } = this.options;
    const { applied } = sql
      .exec<{ applied: number }>("SELECT migrations AS applied FROM guardrayl_room")
      .one();
    for (const migration of migrations.slice(applied)) {
      sql.exec(migration);
    }
    sql.exec("UPDATE guardrayl_room SET migrations = ?", Math.max(applied, migrations.length));
  }
}
