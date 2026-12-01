import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { buildCatalog, type NowelSource, type RawData } from "./lib/build.ts";
import { parseDuffusGuides } from "./lib/parse-duffus.ts";
import { parseSeriesIcons } from "./lib/parse-series-icons.ts";
import { catalogDir, latestRawVersion, rawDir, sourcesDir } from "./paths.ts";

async function readJson<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, "utf8")) as T;
}

async function main() {
  const version = await latestRawVersion();
  const raw = rawDir(version);
  const sources = sourcesDir(version);
  const data: RawData = {
    gameVersion: version,
    quests: await readJson(join(raw, "quests.json")),
    categories: await readJson(join(raw, "quest-categories.json")),
    steps: await readJson(join(raw, "quest-steps.json")),
    objectives: await readJson(join(raw, "quest-objectives.json")),
    npcs: await readJson(join(raw, "npcs.json")),
    monsters: await readJson(join(raw, "monsters.json")),
    items: await readJson(join(raw, "items.json")),
    maps: await readJson(join(raw, "map-positions.json")),
    subAreas: await readJson(join(raw, "subareas.json")),
    areas: await readJson(join(raw, "areas.json")),
    achievements: await readJson(join(raw, "achievements.json")),
    achievementObjectives: await readJson(join(raw, "achievement-objectives.json")),
    achievementCategories: await readJson(join(raw, "achievement-categories.json")),
  };
  const duffusPath = join(sources, "duffus-guides.txt");
  const nowelPath = join(sources, "nowel.json");
  const duffus = existsSync(duffusPath) ? parseDuffusGuides(await readFile(duffusPath, "utf8")) : null;
  const seriesIconsPath = join(sources, "series-icons.txt");
  const seriesIcons = existsSync(seriesIconsPath) ? parseSeriesIcons(await readFile(seriesIconsPath, "utf8")) : null;
  const nowel = existsSync(nowelPath) ? await readJson<NowelSource>(nowelPath) : null;
  if (!duffus) console.warn("Duffus reading missing, guide series skipped");
  if (!nowel) console.warn("Nowel reading missing, Nowel series skipped");

  const { catalog, report } = buildCatalog({
    raw: data,
    duffus,
    nowel,
    builtAt: new Date().toISOString(),
    mapImage: (mapId) => `maps/${mapId}.webp`,
    seriesIcons,
  });

  const out = catalogDir();
  await mkdir(out, { recursive: true });
  await writeFile(join(out, "catalog.json"), JSON.stringify(catalog));
  await writeFile(join(out, "meta.json"), JSON.stringify(catalog.meta, null, 2));
  await writeFile(join(sources, "match-report.json"), JSON.stringify({ report, unmatched: catalog.unmatched }, null, 2));
  console.log(JSON.stringify(catalog.meta.counts));
  console.log(JSON.stringify(report.duffusSlugs), JSON.stringify(report.labels));
  console.log(`dofusdb slug collisions: ${report.dofusDbSlugCollisions.length}, achievement series: ${report.achievementSeries}`);

  const failures: string[] = [];
  if (catalog.quests.length === 0) failures.push("no quest");
  if (duffus && duffus.guides.length === 0) failures.push("no Duffus guide");
  const orphanSteps = catalog.steps.filter((step) => !catalog.quests.some((quest) => quest.id === step.questId));
  if (orphanSteps.length > 0) failures.push(`${orphanSteps.length} orphan steps`);
  if (failures.length > 0) {
    console.error(`Checks failed: ${failures.join(", ")}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
