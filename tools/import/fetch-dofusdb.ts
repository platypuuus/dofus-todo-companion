import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { rawDir } from "./paths.ts";

const API = "https://api.dofusdb.fr";
const PAGE = 50;
const CONCURRENCY = 4;

type Endpoint = { name: string; select: string[] };

const ENDPOINTS: Endpoint[] = [
  {
    name: "quests",
    select: ["id", "categoryId", "levelMin", "levelMax", "stepIds", "startCriterion", "isEvent", "startPosition", "name", "slug", "need", "repeatType", "isDungeonQuest", "isPartyQuest"],
  },
  { name: "quest-categories", select: ["id", "order", "questIds", "name"] },
  { name: "quest-steps", select: ["id", "questId", "optimalLevel", "objectiveIds", "name", "description"] },
  { name: "quest-objectives", select: ["id", "stepId", "typeId", "parameters", "coords", "mapId", "text"] },
  { name: "quest-objective-types", select: ["id", "name"] },
  { name: "npcs", select: ["id", "name"] },
  { name: "monsters", select: ["id", "name"] },
  { name: "items", select: ["id", "name", "iconId", "typeId", "level"] },
  { name: "map-positions", select: ["id", "posX", "posY", "subAreaId", "worldMap", "name"] },
  { name: "subareas", select: ["id", "areaId", "name"] },
  { name: "areas", select: ["id", "name"] },
  { name: "achievements", select: ["id", "categoryId", "iconId", "name", "description", "objectiveIds", "level", "order", "slug"] },
  { name: "achievement-objectives", select: ["id", "achievementId", "order", "criterion", "name"] },
  { name: "achievement-categories", select: ["id", "parentId", "name", "order", "achievementIds"] },
];

const DROP = new Set(["_id", "map", "type", "category", "createdAt", "updatedAt", "readableCriterion", "steps", "rewards", "img"]);

function strip(record: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (DROP.has(key)) continue;
    out[key] = value;
  }
  return out;
}

async function getJson(url: string, attempt = 0): Promise<unknown> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} ${url}`);
    return await response.json();
  } catch (error) {
    if (attempt >= 4) throw error;
    await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    return getJson(url, attempt + 1);
  }
}

type Page = { total: number; data: Record<string, unknown>[] };

function pageUrl(endpoint: Endpoint, skip: number): string {
  const params = new URLSearchParams();
  params.set("$limit", String(PAGE));
  params.set("$skip", String(skip));
  params.set("$sort[id]", "1");
  for (const field of endpoint.select) params.append("$select[]", field);
  return `${API}/${endpoint.name}?${params.toString()}`;
}

async function fetchAll(endpoint: Endpoint): Promise<Record<string, unknown>[]> {
  const first = (await getJson(pageUrl(endpoint, 0))) as Page;
  const skips: number[] = [];
  for (let skip = PAGE; skip < first.total; skip += PAGE) skips.push(skip);
  const pages: Record<string, unknown>[][] = [first.data];
  let index = 0;
  async function worker() {
    while (index < skips.length) {
      const skip = skips[index++];
      const page = (await getJson(pageUrl(endpoint, skip))) as Page;
      pages.push(page.data);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  const all = pages.flat().map(strip);
  const unique = new Map<number, Record<string, unknown>>();
  for (const record of all) unique.set(record.id as number, record);
  const result = [...unique.values()].sort((a, b) => (a.id as number) - (b.id as number));
  if (result.length !== first.total) {
    throw new Error(`${endpoint.name}: expected ${first.total}, got ${result.length}`);
  }
  return result;
}

async function main() {
  const version = (await getJson(`${API}/version`)) as string;
  const dir = rawDir(version);
  await mkdir(dir, { recursive: true });
  const counts: Record<string, number> = {};
  for (const endpoint of ENDPOINTS) {
    const records = await fetchAll(endpoint);
    counts[endpoint.name] = records.length;
    await writeFile(join(dir, `${endpoint.name}.json`), JSON.stringify(records));
    console.log(`${endpoint.name}: ${records.length}`);
  }
  await writeFile(
    join(dir, "meta.json"),
    JSON.stringify({ gameVersion: version, fetchedAt: new Date().toISOString(), source: API, counts }, null, 2),
  );
  console.log(`game version ${version} -> ${dir}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
