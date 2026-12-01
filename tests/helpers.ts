import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { indexCatalog, type CatalogIndex } from "../src/catalog/catalog-index.ts";
import type { Catalog } from "../src/catalog/types.ts";
import type { Db, SqlValue } from "../src/storage/db.ts";
import { emptyProfileData, type ProfileData } from "../src/domain/user-types.ts";

export function fixturePath(name: string): string {
  return join(import.meta.dirname, "fixtures", name);
}

export function readFixture(name: string): string {
  return readFileSync(fixturePath(name), "utf8");
}

export function mocIndex(): CatalogIndex {
  return indexCatalog(JSON.parse(readFixture("moc_catalog.json")) as Catalog);
}

export function sqliteDb(): Db {
  const database = new DatabaseSync(":memory:");
  const convert = (sql: string, params: SqlValue[]) => {
    const ordered: SqlValue[] = [];
    const text = sql.replace(/\$(\d+)/g, (_, index: string) => {
      ordered.push(params[Number(index) - 1]);
      return "?";
    });
    return { text, ordered };
  };
  return {
    async execute(sql: string, params: SqlValue[] = []) {
      const { text, ordered } = convert(sql, params);
      database.prepare(text).run(...ordered);
    },
    async select<T>(sql: string, params: SqlValue[] = []) {
      const { text, ordered } = convert(sql, params);
      return database.prepare(text).all(...ordered) as T[];
    },
  };
}

export function profileData(patch: Partial<ProfileData> = {}): ProfileData {
  return { ...emptyProfileData(), ...patch };
}

export function clock(start = Date.UTC(2026, 0, 1)) {
  let current = start;
  return () => new Date((current += 1000)).toISOString();
}
