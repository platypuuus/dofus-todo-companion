import Database from "@tauri-apps/plugin-sql";
import type { Db, SqlValue } from "./db.ts";

export async function openTauriDb(): Promise<Db> {
  const database = await Database.load("sqlite:dofus-todo-companion.db");
  return {
    async execute(sql: string, params: SqlValue[] = []) {
      await database.execute(sql, params);
    },
    async select<T>(sql: string, params: SqlValue[] = []) {
      return database.select<T[]>(sql, params);
    },
  };
}
