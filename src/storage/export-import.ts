import type { SqlValue } from "./db.ts";
import type { Repository } from "./repository.ts";

export const EXPORT_TABLES = ["profile", "followed_series", "custom_series", "quest_state", "quest_done_once", "step_state", "note", "history_event"] as const;

const OPTIONAL_TABLES: readonly string[] = ["quest_done_once"];

export type ExportTable = (typeof EXPORT_TABLES)[number];

export type ExportFile = {
  app: "dofus-todo-companion";
  schemaVersion: 1;
  gameVersion: string;
  exportedAt: string;
  tables: Record<ExportTable, Record<string, SqlValue>[]>;
};

const ALLOWED_COLUMNS: Record<ExportTable, string[]> = {
  profile: ["id", "name", "character_server", "character_name", "character_level", "created_at"],
  followed_series: ["profile_id", "series_id", "priority", "added_at"],
  custom_series: ["id", "profile_id", "name", "quest_ids", "created_at"],
  quest_state: ["profile_id", "quest_id", "status", "source", "updated_at"],
  quest_done_once: ["profile_id", "quest_id", "first_done_at"],
  step_state: ["profile_id", "step_id", "done_at"],
  note: ["profile_id", "target_kind", "target_id", "text", "updated_at"],
  history_event: ["profile_id", "at", "kind", "ref_id", "label"],
};

export async function exportData(repository: Repository, gameVersion: string, profileId: string | null): Promise<ExportFile> {
  const tables = {} as ExportFile["tables"];
  for (const table of EXPORT_TABLES) {
    const rows = await repository.loadAll(table, profileId);
    tables[table] = rows.map((row) => {
      const clean: Record<string, SqlValue> = {};
      for (const column of ALLOWED_COLUMNS[table]) clean[column] = row[column] ?? null;
      return clean;
    });
  }
  return { app: "dofus-todo-companion", schemaVersion: 1, gameVersion, exportedAt: repository.timestamp(), tables };
}

export function parseExport(text: string): ExportFile {
  const data = JSON.parse(text) as Partial<ExportFile>;
  if (data.app !== "dofus-todo-companion" || data.schemaVersion !== 1 || !data.tables) {
    throw new Error("Fichier d'export non reconnu");
  }
  for (const table of EXPORT_TABLES) {
    if (data.tables[table] === undefined && OPTIONAL_TABLES.includes(table)) data.tables[table] = [];
    if (!Array.isArray(data.tables[table])) throw new Error(`Table manquante dans l'export : ${table}`);
  }
  return data as ExportFile;
}

export async function importData(repository: Repository, file: ExportFile): Promise<{ profiles: number; rows: number }> {
  let rows = 0;
  for (const table of EXPORT_TABLES) {
    for (const row of file.tables[table]) {
      const clean: Record<string, SqlValue> = {};
      for (const column of ALLOWED_COLUMNS[table]) {
        const value = row[column];
        clean[column] = typeof value === "string" || typeof value === "number" ? value : null;
      }
      await repository.insertRow(table, clean);
      rows++;
    }
  }
  await repository.backfillDoneOnce();
  return { profiles: file.tables.profile.length, rows };
}
