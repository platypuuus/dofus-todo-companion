import type {
  Catalog,
  CatalogItem,
  CatalogMap,
  CatalogObjective,
  CatalogQuest,
  CatalogSeries,
  CatalogStep,
  RepeatKind,
  SeriesChapter,
  SeriesEntry,
  UnmatchedEntry,
} from "../../../src/catalog/types.ts";
import { duffusSlugFromDofusDbSlug, normalizeName } from "./normalize.ts";
import type { DuffusReading } from "./parse-duffus.ts";
import type { NowelReading } from "./parse-nowel.ts";
import type { SeriesIconSource } from "./parse-series-icons.ts";

type I18n = { fr?: string } | undefined;

export type RawQuest = {
  id: number;
  categoryId: number;
  levelMin: number;
  levelMax: number;
  stepIds: number[];
  startCriterion?: string;
  isEvent?: boolean;
  isDungeonQuest?: boolean;
  repeatType?: number;
  startPosition?: { mapId?: number; npcId?: number }[];
  name: I18n;
  slug?: I18n;
  need?: { quests?: number[] };
};
export type RawStep = { id: number; questId: number; optimalLevel?: number; objectiveIds: number[]; name: I18n; description?: I18n };
export type RawObjective = { id: number; stepId: number; typeId: number; coords?: { x: number; y: number } | null; mapId?: number; text?: I18n };
export type RawNamed = { id: number; name: I18n };
export type RawItem = RawNamed & { iconId?: number; typeId?: number };
export type RawMap = { id: number; posX: number; posY: number; subAreaId: number; name?: I18n };
export type RawSubArea = RawNamed & { areaId: number };
export type RawCategory = RawNamed & { order?: number; questIds: number[] };
export type RawAchievement = RawNamed & { categoryId: number; iconId?: number; objectiveIds: number[]; order?: number };
export type RawAchievementObjective = { id: number; achievementId: number; order?: number; criterion?: string };
export type RawAchievementCategory = RawNamed & { parentId: number; order?: number };

export type RawData = {
  gameVersion: string;
  quests: RawQuest[];
  categories: RawCategory[];
  steps: RawStep[];
  objectives: RawObjective[];
  npcs: RawNamed[];
  monsters: RawNamed[];
  items: RawItem[];
  maps: RawMap[];
  subAreas: RawSubArea[];
  areas: RawNamed[];
  achievements: RawAchievement[];
  achievementObjectives: RawAchievementObjective[];
  achievementCategories: RawAchievementCategory[];
};

export type NowelSource = NowelReading & { url: string; readAt: string };

export type BuildInput = {
  raw: RawData;
  duffus: DuffusReading | null;
  nowel: NowelSource | null;
  builtAt: string;
  mapImage: (mapId: number) => string | null;
  seriesIcons?: Map<string, SeriesIconSource> | null;
};

export type MatchReport = {
  duffusSlugs: { total: number; matched: number; ambiguous: number; missing: number };
  labels: { total: number; matched: number; ambiguous: number; missing: number };
  dofusDbSlugCollisions: { slug: string; questIds: number[] }[];
  achievementSeries: number;
};

const DOFUS_TYPE_ID = 23;
const DOFUSDB = "https://api.dofusdb.fr";

function fr(value: I18n): string {
  return value?.fr?.trim() ?? "";
}

function indexBy<T, K>(values: T[], key: (value: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const value of values) {
    const k = key(value);
    const list = map.get(k);
    if (list) list.push(value);
    else map.set(k, [value]);
  }
  return map;
}

const MARKER = /\{(\w+),([^}]*)\}/g;

export function renderObjectiveText(
  text: string,
  lookup: {
    npc: (id: number) => string | undefined;
    monster: (id: number) => string | undefined;
    item: (id: number) => string | undefined;
    map: (id: number) => RawMap | undefined;
    subArea: (id: number) => string | undefined;
  },
): string {
  return text.replace(MARKER, (whole, kind: string, args: string) => {
    const [idPart, labelPart] = args.split("::");
    const id = Number(idPart.split(",")[0]);
    switch (kind) {
      case "npc":
        return lookup.npc(id) ?? `PNJ #${id}`;
      case "monster":
        return lookup.monster(id) ?? `monstre #${id}`;
      case "item":
        return lookup.item(id) ?? `objet #${id}`;
      case "subarea":
        return lookup.subArea(id) ?? `zone #${id}`;
      case "map": {
        const map = lookup.map(id);
        const position = map ? `[${map.posX},${map.posY}]` : `#${id}`;
        return labelPart ? `${labelPart} ${position}` : position;
      }
      default:
        return whole;
    }
  });
}

export function markerIds(text: string, kind: string): number[] {
  const ids: number[] = [];
  for (const match of text.matchAll(MARKER)) {
    if (match[1] === kind) ids.push(Number(match[2].split("::")[0].split(",")[0]));
  }
  return ids;
}

const REPEAT_KINDS = new Map<number, RepeatKind | null>([
  [0, null],
  [1, "daily"],
  [2, "weekly"],
  [3, "almanax"],
  [-1, "special"],
]);

export function repeatKind(repeatType: number | undefined): RepeatKind | null {
  const kind = REPEAT_KINDS.get(repeatType ?? 0);
  if (kind === undefined) throw new Error(`Unknown repeatType ${repeatType}`);
  return kind;
}

export function buildCatalog(input: BuildInput): { catalog: Catalog; report: MatchReport } {
  const { raw } = input;
  const npcNames = new Map(raw.npcs.map((npc) => [npc.id, fr(npc.name)]));
  const monsterNames = new Map(raw.monsters.map((monster) => [monster.id, fr(monster.name)]));
  const itemsById = new Map(raw.items.map((item) => [item.id, item]));
  const mapsById = new Map(raw.maps.map((map) => [map.id, map]));
  const subAreasById = new Map(raw.subAreas.map((subArea) => [subArea.id, subArea]));
  const stepsById = new Map(raw.steps.map((step) => [step.id, step]));
  const objectivesById = new Map(raw.objectives.map((objective) => [objective.id, objective]));

  const usedNpcs = new Set<number>();
  const usedMaps = new Set<number>();
  const usedItems = new Set<number>();

  const quests: CatalogQuest[] = [];
  const steps: CatalogStep[] = [];
  const objectives: CatalogObjective[] = [];

  for (const rawQuest of raw.quests) {
    const name = fr(rawQuest.name);
    if (!name) continue;
    const slug = rawQuest.slug?.fr ?? "";
    const starts = (rawQuest.startPosition ?? []).map((start) => {
      const npcId = start.npcId && start.npcId > 0 ? start.npcId : null;
      const mapId = start.mapId && start.mapId > 0 && mapsById.has(start.mapId) ? start.mapId : null;
      if (npcId) usedNpcs.add(npcId);
      if (mapId) usedMaps.add(mapId);
      return { npcId, mapId };
    });
    const stepIds = rawQuest.stepIds.filter((id) => stepsById.has(id));
    quests.push({
      id: rawQuest.id,
      name,
      slug,
      duffusSlug: duffusSlugFromDofusDbSlug(slug || name),
      categoryId: rawQuest.categoryId,
      levelMin: rawQuest.levelMin,
      levelMax: rawQuest.levelMax,
      isEvent: Boolean(rawQuest.isEvent),
      isDungeon: Boolean(rawQuest.isDungeonQuest),
      repeat: repeatKind(rawQuest.repeatType),
      prerequisiteQuestIds: rawQuest.need?.quests ?? [],
      criterion: rawQuest.startCriterion ?? "",
      starts,
      stepIds,
    });
    stepIds.forEach((stepId, order) => {
      const rawStep = stepsById.get(stepId)!;
      const objectiveIds = rawStep.objectiveIds.filter((id) => objectivesById.has(id));
      steps.push({
        id: rawStep.id,
        questId: rawQuest.id,
        order,
        name: fr(rawStep.name),
        description: fr(rawStep.description),
        optimalLevel: rawStep.optimalLevel ?? rawQuest.levelMin,
        objectiveIds,
      });
      for (const objectiveId of objectiveIds) {
        const rawObjective = objectivesById.get(objectiveId)!;
        const text = fr(rawObjective.text);
        const npcIds = markerIds(text, "npc");
        npcIds.forEach((id) => usedNpcs.add(id));
        markerIds(text, "item").forEach((id) => usedItems.add(id));
        markerIds(text, "map").forEach((id) => mapsById.has(id) && usedMaps.add(id));
        const mapId = rawObjective.mapId && mapsById.has(rawObjective.mapId) ? rawObjective.mapId : null;
        if (mapId) usedMaps.add(mapId);
        const map = mapId ? mapsById.get(mapId) : undefined;
        const coords = rawObjective.coords ?? (map ? { x: map.posX, y: map.posY } : null);
        objectives.push({
          id: rawObjective.id,
          stepId: rawStep.id,
          typeId: rawObjective.typeId,
          text: renderObjectiveText(text, {
            npc: (id) => npcNames.get(id) || undefined,
            monster: (id) => monsterNames.get(id) || undefined,
            item: (id) => fr(itemsById.get(id)?.name) || undefined,
            map: (id) => mapsById.get(id),
            subArea: (id) => fr(subAreasById.get(id)?.name) || undefined,
          }),
          mapId,
          coords,
          npcIds,
        });
      }
    });
  }

  const questById = new Map(quests.map((quest) => [quest.id, quest]));
  const bySlug = indexBy(quests, (quest) => quest.duffusSlug);
  const byName = indexBy(quests, (quest) => normalizeName(quest.name));
  const stepsByName = indexBy(steps, (step) => normalizeName(step.name));

  const report: MatchReport = {
    duffusSlugs: { total: 0, matched: 0, ambiguous: 0, missing: 0 },
    labels: { total: 0, matched: 0, ambiguous: 0, missing: 0 },
    dofusDbSlugCollisions: [...bySlug.entries()]
      .filter(([, list]) => list.length > 1)
      .map(([slug, list]) => ({ slug, questIds: list.map((quest) => quest.id) })),
    achievementSeries: 0,
  };

  const unmatched: UnmatchedEntry[] = [];
  const duffusPages = new Set<number>();

  function resolveCandidates(candidates: CatalogQuest[] | undefined): { id: number | null; ambiguous: boolean } {
    if (!candidates || candidates.length === 0) return { id: null, ambiguous: false };
    if (candidates.length === 1) return { id: candidates[0].id, ambiguous: false };
    const nonEvent = candidates.filter((quest) => !quest.isEvent && quest.repeat === null);
    if (nonEvent.length === 1) return { id: nonEvent[0].id, ambiguous: false };
    return { id: null, ambiguous: true };
  }

  function matchLabel(label: string): { id: number | null; ambiguous: boolean } {
    const key = normalizeName(label);
    const direct = resolveCandidates(byName.get(key));
    if (direct.id !== null || direct.ambiguous) return direct;
    const fromSteps = stepsByName.get(key);
    if (fromSteps) {
      const questIds = [...new Set(fromSteps.map((step) => step.questId))];
      return resolveCandidates(questIds.map((id) => questById.get(id)!).filter(Boolean));
    }
    return { id: null, ambiguous: false };
  }

  function dofusItemFor(label: string | null): number | null {
    if (!label) return null;
    const key = normalizeName(label);
    const candidates = raw.items
      .filter((item) => item.typeId === DOFUS_TYPE_ID && normalizeName(fr(item.name)) === key)
      .sort((a, b) => a.id - b.id);
    return candidates[0]?.id ?? null;
  }

  const series: CatalogSeries[] = [];

  if (input.duffus) {
    for (const guide of input.duffus.guides) {
      const seriesId = `duffus:${guide.slug}`;
      const chapters: SeriesChapter[] = guide.chapters.map((chapter) => {
        const entries: SeriesEntry[] = [];
        for (const entry of chapter.entries) {
          if (entry.kind === "quest") {
            report.duffusSlugs.total++;
            const result = resolveCandidates(bySlug.get(entry.slug));
            if (result.id !== null) duffusPages.add(result.id);
            const fallback = result.id === null && !result.ambiguous ? matchLabel(entry.label) : result;
            if (fallback.id !== null) {
              report.duffusSlugs.matched++;
              entries.push({ questId: fallback.id });
            } else {
              if (fallback.ambiguous) report.duffusSlugs.ambiguous++;
              else report.duffusSlugs.missing++;
              const url = `https://duffus.fr/quete/${entry.slug}`;
              unmatched.push({ seriesId, chapter: chapter.title, label: entry.label, reason: fallback.ambiguous ? "homonymes DofusDB" : "slug absent de DofusDB", url });
              entries.push({ label: entry.label, url });
            }
          } else {
            report.labels.total++;
            const result = matchLabel(entry.label);
            if (result.id !== null) {
              report.labels.matched++;
              entries.push({ questId: result.id });
            } else {
              if (result.ambiguous) report.labels.ambiguous++;
              else report.labels.missing++;
              unmatched.push({ seriesId, chapter: chapter.title, label: entry.label, reason: result.ambiguous ? "homonymes DofusDB" : "nom absent de DofusDB", url: null });
              entries.push({ label: entry.label, url: null });
            }
          }
        }
        return { title: chapter.title, group: chapter.group || null, entries };
      });
      const dofusItemId = dofusItemFor(guide.dofusLabel);
      if (dofusItemId) usedItems.add(dofusItemId);
      series.push({
        id: seriesId,
        kind: "duffus_guide",
        name: guide.title,
        sourceUrl: `https://duffus.fr/guide/${guide.slug}`,
        dofusItemId,
        icon: null,
        iconSource: null,
        parentLabel: "Guides Duffus",
        chapters,
      });
    }
  }

  if (input.nowel) {
    const seriesId = "nowel:ile-de-nowel";
    const seen = new Set<number>();
    const chapters: SeriesChapter[] = input.nowel.chapters.map((chapter) => {
      const entries: SeriesEntry[] = [];
      for (const entry of chapter.entries) {
        report.labels.total++;
        const result = matchLabel(entry.label);
        if (result.id !== null) {
          report.labels.matched++;
          if (seen.has(result.id)) continue;
          seen.add(result.id);
          entries.push({ questId: result.id });
        } else {
          if (result.ambiguous) report.labels.ambiguous++;
          else report.labels.missing++;
          unmatched.push({ seriesId, chapter: chapter.title, label: entry.label, reason: result.ambiguous ? "homonymes DofusDB" : "nom absent de DofusDB", url: entry.url });
          entries.push({ label: entry.label, url: entry.url });
        }
      }
      return { title: chapter.title, group: null, entries };
    });
    series.push({
      id: seriesId,
      kind: "nowel_page",
      name: input.nowel.title,
      sourceUrl: input.nowel.url,
      dofusItemId: null,
      icon: null,
      iconSource: null,
      parentLabel: "dofuspourlesnoobs.com",
      chapters,
    });
  }

  const categories = [...raw.categories].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  for (const category of categories) {
    const questIds = category.questIds.filter((id) => questById.has(id));
    if (questIds.length === 0) continue;
    series.push({
      id: `category:${category.id}`,
      kind: "dofusdb_category",
      name: fr(category.name),
      sourceUrl: null,
      dofusItemId: null,
      icon: null,
      iconSource: null,
      parentLabel: "Catégories DofusDB",
      chapters: [{ title: fr(category.name), group: null, entries: questIds.map((questId) => ({ questId })) }],
    });
  }

  const achievementObjectives = indexBy(raw.achievementObjectives, (objective) => objective.achievementId);
  const achievementCategories = new Map(raw.achievementCategories.map((category) => [category.id, category]));
  function categoryPath(id: number): string {
    const names: string[] = [];
    let current = achievementCategories.get(id);
    while (current) {
      names.unshift(fr(current.name));
      current = current.parentId ? achievementCategories.get(current.parentId) : undefined;
    }
    return names.join(" › ");
  }
  for (const achievement of raw.achievements) {
    const objectivesOf = [...(achievementObjectives.get(achievement.id) ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const questIds: number[] = [];
    for (const objective of objectivesOf) {
      for (const match of (objective.criterion ?? "").matchAll(/Qf=(\d+)/g)) {
        const id = Number(match[1]);
        if (questById.has(id) && !questIds.includes(id)) questIds.push(id);
      }
    }
    if (questIds.length === 0) continue;
    report.achievementSeries++;
    series.push({
      id: `achievement:${achievement.id}`,
      kind: "achievement",
      name: fr(achievement.name),
      sourceUrl: null,
      dofusItemId: null,
      icon: achievement.iconId ? `series/achievement-${achievement.iconId}.webp` : null,
      iconSource: achievement.iconId ? `${DOFUSDB}/img/achievements/${achievement.iconId}.png` : null,
      parentLabel: categoryPath(achievement.categoryId) || "Succès",
      chapters: [{ title: fr(achievement.name), group: null, entries: questIds.map((questId) => ({ questId })) }],
    });
  }

  for (const entry of series) {
    if (entry.dofusItemId !== null) continue;
    const source = input.seriesIcons?.get(entry.id);
    if (!source) continue;
    entry.icon = `series/${entry.id.replace(/[^a-z0-9-]/gi, "-")}.webp`;
    entry.iconSource = source.url;
  }

  const maps: CatalogMap[] = [...usedMaps]
    .sort((a, b) => a - b)
    .map((id) => {
      const map = mapsById.get(id)!;
      const name = fr(map.name);
      return { id, x: map.posX, y: map.posY, subAreaId: map.subAreaId, name: name && name !== "0" ? name : null, image: input.mapImage(id) };
    });

  const items: CatalogItem[] = [...usedItems]
    .filter((id) => itemsById.has(id))
    .sort((a, b) => a - b)
    .map((id) => {
      const item = itemsById.get(id)!;
      const isDofus = item.typeId === DOFUS_TYPE_ID && series.some((entry) => entry.dofusItemId === id);
      return { id, name: fr(item.name), icon: isDofus && item.iconId ? `items/${item.iconId}.png` : null };
    });

  const npcs = [...usedNpcs]
    .filter((id) => npcNames.has(id))
    .sort((a, b) => a - b)
    .map((id) => ({ id, name: npcNames.get(id)! }));

  const catalog: Catalog = {
    meta: {
      gameVersion: raw.gameVersion,
      builtAt: input.builtAt,
      sources: [
        { name: "DofusDB", url: DOFUSDB, readAt: null },
        ...(input.duffus ? [{ name: "Duffus", url: input.duffus.source ?? "https://duffus.fr/guides", readAt: input.duffus.readAt }] : []),
        ...(input.nowel ? [{ name: "dofuspourlesnoobs.com", url: input.nowel.url, readAt: input.nowel.readAt }] : []),
      ],
      counts: {
        quests: quests.length,
        steps: steps.length,
        objectives: objectives.length,
        series: series.length,
        maps: maps.length,
        unmatched: unmatched.length,
      },
    },
    quests,
    steps,
    objectives,
    npcs,
    maps,
    subAreas: raw.subAreas.map((subArea) => ({ id: subArea.id, name: fr(subArea.name), areaId: subArea.areaId })),
    areas: raw.areas.map((area) => ({ id: area.id, name: fr(area.name) })),
    items,
    categories: raw.categories.map((category) => ({ id: category.id, name: fr(category.name), order: category.order ?? 0 })),
    series,
    duffusPages: [...duffusPages].sort((a, b) => a - b),
    unmatched,
  };
  return { catalog, report };
}
