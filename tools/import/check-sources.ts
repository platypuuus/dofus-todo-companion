import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Catalog } from "../../src/catalog/types.ts";
import type { MatchReport, RawAchievement, RawAchievementObjective, RawObjective } from "./lib/build.ts";
import { normalizeName } from "./lib/normalize.ts";
import { ROOT, catalogDir, latestRawVersion, rawDir, sourcesDir } from "./paths.ts";

const SAMPLE_SIZE = 20;
const SEED = 20261201;

function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

async function readJson<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, "utf8")) as T;
}

type LocalQuests = { server?: { name?: string }; character?: string; quests: { quest_id: number; name: string }[] };

async function main() {
  const version = await latestRawVersion();
  const raw = rawDir(version);
  const meta = await readJson<{ counts: Record<string, number>; fetchedAt: string }>(join(raw, "meta.json"));
  const catalog = await readJson<Catalog>(join(catalogDir(), "catalog.json"));
  const { report } = await readJson<{ report: MatchReport }>(join(sourcesDir(version), "match-report.json"));
  const objectives = await readJson<RawObjective[]>(join(raw, "quest-objectives.json"));
  const achievements = await readJson<RawAchievement[]>(join(raw, "achievements.json"));
  const achievementObjectives = await readJson<RawAchievementObjective[]>(join(raw, "achievement-objectives.json"));
  const questsById = new Map(catalog.quests.map((quest) => [quest.id, quest]));

  const npcTypes = new Map<number, number>();
  for (const objective of objectives) {
    if (/\{npc,/.test(objective.text?.fr ?? "")) npcTypes.set(objective.typeId, (npcTypes.get(objective.typeId) ?? 0) + 1);
  }

  const criterionKeys = new Map<string, number>();
  for (const quest of catalog.quests) {
    for (const match of quest.criterion.matchAll(/([A-Za-z]{2})[=<>!~]/g)) criterionKeys.set(match[1], (criterionKeys.get(match[1]) ?? 0) + 1);
  }

  const random = seededRandom(SEED);
  const pool = [...achievements];
  const sample: RawAchievement[] = [];
  while (sample.length < SAMPLE_SIZE && pool.length > 0) sample.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  const sampleRows = sample.map((achievement) => {
    const criteria = achievementObjectives.filter((objective) => objective.achievementId === achievement.id).map((objective) => objective.criterion ?? "");
    const questIds = criteria.flatMap((criterion) => [...criterion.matchAll(/Qf=(\d+)/g)].map((match) => Number(match[1])));
    const names = questIds.map((id) => questsById.get(id)?.name ?? `#${id} inconnue`);
    return `| ${achievement.id} | ${achievement.name?.fr ?? ""} | ${questIds.length} | ${names.join(", ") || "—"} |`;
  });
  const linked = achievements.filter((achievement) =>
    achievementObjectives.some((objective) => objective.achievementId === achievement.id && /Qf=\d+/.test(objective.criterion ?? "")),
  ).length;

  let localSection: string[];
  try {
    const response = await fetch("http://127.0.0.1:8000/api/quests", { signal: AbortSignal.timeout(3000) });
    const local = (await response.json()) as LocalQuests;
    let sameName = 0;
    const differences: string[] = [];
    for (const quest of local.quests) {
      const dofusdb = questsById.get(quest.quest_id);
      if (dofusdb && normalizeName(dofusdb.name) === normalizeName(quest.name)) sameName++;
      else differences.push(`- ${quest.quest_id} : API « ${quest.name} », DofusDB « ${dofusdb?.name ?? "absente"} »`);
    }
    localSection = [
      `- Réponse lue : ${local.quests.length} quêtes terminées.`,
      `- \`quest_id\` présent dans DofusDB avec le même nom : ${sameName} / ${local.quests.length}.`,
      ...(differences.length ? ["- Écarts :", ...differences.slice(0, 20)] : ["- Aucun écart : `quest_id` correspond à l'`id` DofusDB."]),
    ];
  } catch (error) {
    localSection = [`- API locale injoignable (${String(error)}). Vérification à refaire quand elle tourne.`];
  }

  const unmatched = catalog.unmatched.map((entry) => `| ${entry.seriesId} | ${entry.chapter} | ${entry.label} | ${entry.reason} |`);

  const lines = [
    "# Contrôle des sources",
    "",
    `Généré par \`npm run sources:check\` le ${new Date().toISOString().slice(0, 10)}. Version du jeu : ${version} (point d'accès DofusDB \`/version\`).`,
    "",
    "## DofusDB",
    "",
    `Lecture du ${meta.fetchedAt.slice(0, 10)}.`,
    "",
    "| Point d'accès | Éléments |",
    "|---|---|",
    ...Object.entries(meta.counts).map(([name, count]) => `| \`/${name}\` | ${count} |`),
    "",
    "- Noms d'objets : `/items`. Noms de sous-zones : `/subareas`, de zones : `/areas`. Noms de monstres : `/monsters`.",
    "- Position d'un objectif : `coords` quand il est fourni, sinon `posX`/`posY` de sa carte (`mapId`).",
    "",
    "### Types d'objectifs qui citent un PNJ (marqueur `{npc,ID}` dans le texte)",
    "",
    "| typeId | Objectifs |",
    "|---|---|",
    ...[...npcTypes.entries()].sort((a, b) => a[0] - b[0]).map(([type, count]) => `| ${type} | ${count} |`),
    "",
    "### Conditions de `startCriterion`",
    "",
    "Évaluées par l'application : `PL` (niveau du personnage) et `Qf` (quête terminée). Les autres sont affichées comme « condition non vérifiée ».",
    "",
    "| Clé | Quêtes |",
    "|---|---|",
    ...[...criterionKeys.entries()].sort((a, b) => b[1] - a[1]).map(([key, count]) => `| ${key} | ${count} |`),
    "",
    "## Slugs",
    "",
    `- Slugs Duffus calculés depuis \`slug.fr\` : ${catalog.quests.length} quêtes, ${report.dofusDbSlugCollisions.length} slugs partagés par plusieurs quêtes :`,
    ...report.dofusDbSlugCollisions.map((collision) => `  - \`${collision.slug}\` : ${collision.questIds.length} quêtes (${collision.questIds.slice(0, 8).join(", ")}${collision.questIds.length > 8 ? "…" : ""})`),
    `- Quêtes lues dans les 30 guides Duffus (liens \`/quete/<slug>\`) : ${report.duffusSlugs.matched} rapprochées sur ${report.duffusSlugs.total}, ${report.duffusSlugs.missing} absentes, ${report.duffusSlugs.ambiguous} ambiguës.`,
    `- Quêtes citées par leur nom (liens externes des guides Duffus et page Nowel) : ${report.labels.matched} rapprochées sur ${report.labels.total}, ${report.labels.missing} absentes, ${report.labels.ambiguous} ambiguës.`,
    "- Guide `/guide/dofus-des-glaces` (DDG) : lu et rapproché comme les autres.",
    "",
    "## Succès → quêtes",
    "",
    `Lien trouvé dans \`/achievement-objectives\` : critère \`Qf=<id de quête>\`. ${linked} succès sur ${achievements.length} citent au moins une quête. Échantillon de ${SAMPLE_SIZE} succès tirés au hasard (graine ${SEED}) :`,
    "",
    "| Succès | Nom | Quêtes liées | Quêtes |",
    "|---|---|---|---|",
    ...sampleRows,
    "",
    "## API locale dofus-price-captor",
    "",
    ...localSection,
    "",
    "## Entrées non rapprochées (à revoir avec le client)",
    "",
    "| Série | Chapitre | Libellé lu | Motif |",
    "|---|---|---|---|",
    ...unmatched,
    "",
  ];
  await writeFile(join(ROOT, "docs", "sources-check.md"), lines.join("\n"));
  console.log(`docs/sources-check.md written, ${catalog.unmatched.length} unmatched entries`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
