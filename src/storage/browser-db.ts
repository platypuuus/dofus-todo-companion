import type { Db, SqlValue } from "./db.ts";

const STORAGE_KEY = "dofus-todo-companion-preview-db";

function toNamed(sql: string, params: SqlValue[]): Record<string, SqlValue> {
  const bound: Record<string, SqlValue> = {};
  params.forEach((value, index) => {
    if (sql.includes(`$${index + 1}`)) bound[`$${index + 1}`] = value;
  });
  return bound;
}

function encode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function decode(text: string): Uint8Array {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export async function openBrowserDb(): Promise<Db> {
  const module = await import("sql.js/dist/sql-asm.js");
  const SQL = await module.default();
  const saved = localStorage.getItem(STORAGE_KEY);
  const database = saved ? new SQL.Database(decode(saved)) : new SQL.Database();
  let timer: ReturnType<typeof setTimeout> | null = null;
  function persist() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => localStorage.setItem(STORAGE_KEY, encode(database.export())), 200);
  }
  return {
    async execute(sql: string, params: SqlValue[] = []) {
      database.run(sql, toNamed(sql, params));
      persist();
    },
    async select<T>(sql: string, params: SqlValue[] = []) {
      const statement = database.prepare(sql);
      statement.bind(toNamed(sql, params));
      const rows: T[] = [];
      while (statement.step()) rows.push(statement.getAsObject() as T);
      statement.free();
      return rows;
    },
  };
}
