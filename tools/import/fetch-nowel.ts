import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { latestRawVersion, sourcesDir } from "./paths.ts";
import { parseNowelPage } from "./lib/parse-nowel.ts";

const URL = "https://www.dofuspourlesnoobs.com/icircle-de-nowel.html";

async function main() {
  const version = await latestRawVersion();
  const dir = sourcesDir(version);
  await mkdir(dir, { recursive: true });
  const response = await fetch(URL);
  if (!response.ok) throw new Error(`${response.status} ${URL}`);
  const html = await response.text();
  await writeFile(join(dir, "nowel.html"), html);
  const reading = parseNowelPage(html);
  const entries = reading.chapters.reduce((sum, chapter) => sum + chapter.entries.length, 0);
  if (entries === 0) throw new Error("No quest entry found in the Nowel page, the page layout may have changed");
  await writeFile(join(dir, "nowel.json"), JSON.stringify({ url: URL, readAt: new Date().toISOString(), ...reading }, null, 2));
  console.log(`nowel: ${reading.chapters.length} chapters, ${entries} entries, banner: ${reading.banner ?? "none"}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
