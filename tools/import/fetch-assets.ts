import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import sharp from "sharp";
import type { Catalog } from "../../src/catalog/types.ts";
import { catalogDir } from "./paths.ts";

const DOFUSDB = "https://api.dofusdb.fr";
const CONCURRENCY = 6;

type Job = { url: string; target: string; transform: (input: Buffer) => Promise<Buffer> };

async function download(url: string, attempt = 0): Promise<Buffer | null> {
  try {
    const response = await fetch(url);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`${response.status} ${url}`);
    return Buffer.from(await response.arrayBuffer());
  } catch (error) {
    if (attempt >= 3) throw error;
    await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    return download(url, attempt + 1);
  }
}

async function main() {
  const out = catalogDir();
  const catalog = JSON.parse(await readFile(join(out, "catalog.json"), "utf8")) as Catalog;
  const jobs: Job[] = [];
  for (const map of catalog.maps) {
    if (!map.image) continue;
    jobs.push({
      url: `${DOFUSDB}/img/maps/0.25/${map.id}.jpg`,
      target: join(out, map.image),
      transform: (input) => sharp(input).resize({ width: 320, withoutEnlargement: true }).webp({ quality: 70 }).toBuffer(),
    });
  }
  for (const item of catalog.items) {
    if (!item.icon) continue;
    const iconId = item.icon.replace(/^items\//, "").replace(/\.png$/, "");
    jobs.push({ url: `${DOFUSDB}/img/items/${iconId}.png`, target: join(out, item.icon), transform: async (input) => input });
  }
  const seriesIcons = new Map<string, string>();
  for (const series of catalog.series) {
    if (series.icon && series.iconSource) seriesIcons.set(series.icon, series.iconSource);
  }
  for (const [icon, url] of seriesIcons) {
    jobs.push({
      url,
      target: join(out, icon),
      transform: (input) => sharp(input).resize({ width: 128, height: 128, fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer(),
    });
  }
  const pending = jobs.filter((job) => !existsSync(job.target));
  console.log(`${jobs.length} assets, ${pending.length} to download`);
  const missing: string[] = [];
  let index = 0;
  let done = 0;
  async function worker() {
    while (index < pending.length) {
      const job = pending[index++];
      const data = await download(job.url);
      if (!data) {
        missing.push(job.url);
        continue;
      }
      await mkdir(dirname(job.target), { recursive: true });
      await writeFile(job.target, await job.transform(data));
      done++;
      if (done % 250 === 0) console.log(`${done}/${pending.length}`);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  await writeFile(join(out, "missing-assets.json"), JSON.stringify(missing, null, 2));
  console.log(`downloaded ${done}, missing ${missing.length}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
