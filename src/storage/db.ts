export type SqlValue = string | number | null;

export interface Db {
  execute(sql: string, params?: SqlValue[]): Promise<void>;
  select<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
}

export const BACKFILL_DONE_ONCE = `INSERT OR IGNORE INTO quest_done_once (profile_id, quest_id, first_done_at)
  SELECT profile_id, quest_id, updated_at FROM quest_state WHERE status IN ('done', 'todo')`;

export const MIGRATIONS: string[][] = [
  [
    `CREATE TABLE IF NOT EXISTS profile (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      character_server TEXT,
      character_name TEXT,
      character_level INTEGER,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS followed_series (
      profile_id TEXT NOT NULL,
      series_id TEXT NOT NULL,
      priority INTEGER NOT NULL DEFAULT 0,
      added_at TEXT NOT NULL,
      PRIMARY KEY (profile_id, series_id)
    )`,
    `CREATE TABLE IF NOT EXISTS custom_series (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      name TEXT NOT NULL,
      quest_ids TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS quest_state (
      profile_id TEXT NOT NULL,
      quest_id INTEGER NOT NULL,
      status TEXT NOT NULL,
      source TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (profile_id, quest_id)
    )`,
    `CREATE TABLE IF NOT EXISTS step_state (
      profile_id TEXT NOT NULL,
      step_id INTEGER NOT NULL,
      done_at TEXT NOT NULL,
      PRIMARY KEY (profile_id, step_id)
    )`,
    `CREATE TABLE IF NOT EXISTS note (
      profile_id TEXT NOT NULL,
      target_kind TEXT NOT NULL,
      target_id TEXT NOT NULL,
      text TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (profile_id, target_kind, target_id)
    )`,
    `CREATE TABLE IF NOT EXISTS history_event (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id TEXT NOT NULL,
      at TEXT NOT NULL,
      kind TEXT NOT NULL,
      ref_id TEXT NOT NULL,
      label TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS history_profile_at ON history_event (profile_id, at)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS history_unique ON history_event (profile_id, at, kind, ref_id)`,
    `CREATE TABLE IF NOT EXISTS collector_snapshot (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      observed_at TEXT,
      server TEXT,
      character TEXT,
      quest_ids TEXT NOT NULL,
      received_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS setting (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )`,
  ],
  [
    `CREATE TABLE IF NOT EXISTS quest_done_once (
      profile_id TEXT NOT NULL,
      quest_id INTEGER NOT NULL,
      first_done_at TEXT NOT NULL,
      PRIMARY KEY (profile_id, quest_id)
    )`,
    BACKFILL_DONE_ONCE,
  ],
];

export async function migrate(db: Db): Promise<number> {
  await db.execute("CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)");
  const rows = await db.select<{ version: number }>("SELECT version FROM schema_version");
  let version = rows[0]?.version ?? 0;
  if (rows.length === 0) await db.execute("INSERT INTO schema_version (version) VALUES (0)");
  while (version < MIGRATIONS.length) {
    for (const statement of MIGRATIONS[version]) await db.execute(statement);
    version++;
    await db.execute("UPDATE schema_version SET version = $1", [version]);
  }
  return version;
}
