import { readdir } from "node:fs/promises";
import { join, resolve } from "node:path";

export const ROOT = resolve(import.meta.dirname, "..", "..");

export function rawDir(version: string): string {
  return join(ROOT, "data", "raw", version);
}

export function sourcesDir(version: string): string {
  return join(ROOT, "data", "sources", version);
}

export function catalogDir(): string {
  return join(ROOT, "public", "catalog");
}

function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export async function latestRawVersion(): Promise<string> {
  if (process.env.GAME_VERSION) return process.env.GAME_VERSION;
  const entries = await readdir(join(ROOT, "data", "raw"));
  const versions = entries.filter((entry) => /^\d+(\.\d+)*$/.test(entry)).sort(compareVersions);
  const latest = versions.at(-1);
  if (!latest) throw new Error("No raw DofusDB dump found, run npm run import:dofusdb first");
  return latest;
}
