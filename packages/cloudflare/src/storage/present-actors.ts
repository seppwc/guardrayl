import type { Actor } from "guardrayl";

/**
 * Remembers whose arrival the app has been told about. A connection can disappear without
 * notice, such as in a crash, so what is stored is compared with who is really connected.
 */
export class PresentActors {
  private readonly sql: SqlStorage;

  constructor(sql: SqlStorage) {
    this.sql = sql;
  }

  createTable(): void {
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS guardrayl_present (id TEXT NOT NULL, role TEXT NOT NULL, PRIMARY KEY (id, role))",
    );
  }

  list(): Actor[] {
    return this.sql.exec<{ id: string; role: string }>("SELECT id, role FROM guardrayl_present").toArray();
  }

  add({ id, role }: Actor): void {
    this.sql.exec("INSERT OR IGNORE INTO guardrayl_present (id, role) VALUES (?, ?)", id, role);
  }

  remove({ id, role }: Actor): void {
    this.sql.exec("DELETE FROM guardrayl_present WHERE id = ? AND role = ?", id, role);
  }
}
