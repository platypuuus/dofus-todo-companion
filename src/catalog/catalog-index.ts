import type {
  Catalog,
  CatalogItem,
  CatalogMap,
  CatalogObjective,
  CatalogQuest,
  CatalogSeries,
  CatalogStep,
  CatalogSubArea,
} from "./types.ts";
import { isQuestEntry } from "./types.ts";

export type CatalogIndex = {
  catalog: Catalog;
  quests: Map<number, CatalogQuest>;
  steps: Map<number, CatalogStep>;
  objectives: Map<number, CatalogObjective>;
  npcs: Map<number, string>;
  maps: Map<number, CatalogMap>;
  subAreas: Map<number, CatalogSubArea>;
  areas: Map<number, string>;
  items: Map<number, CatalogItem>;
  categories: Map<number, string>;
  series: Map<string, CatalogSeries>;
  seriesQuestIds: Map<string, number[]>;
  questSeries: Map<number, string[]>;
};

export function seriesQuestIds(series: CatalogSeries): number[] {
  const ids: number[] = [];
  for (const chapter of series.chapters) {
    for (const entry of chapter.entries) {
      if (isQuestEntry(entry) && !ids.includes(entry.questId)) ids.push(entry.questId);
    }
  }
  return ids;
}

export function indexCatalog(catalog: Catalog): CatalogIndex {
  const series = new Map(catalog.series.map((entry) => [entry.id, entry]));
  const seriesIds = new Map<string, number[]>();
  const questSeries = new Map<number, string[]>();
  for (const entry of catalog.series) {
    const ids = seriesQuestIds(entry);
    seriesIds.set(entry.id, ids);
    for (const id of ids) {
      const list = questSeries.get(id);
      if (list) list.push(entry.id);
      else questSeries.set(id, [entry.id]);
    }
  }
  return {
    catalog,
    quests: new Map(catalog.quests.map((quest) => [quest.id, quest])),
    steps: new Map(catalog.steps.map((step) => [step.id, step])),
    objectives: new Map(catalog.objectives.map((objective) => [objective.id, objective])),
    npcs: new Map(catalog.npcs.map((npc) => [npc.id, npc.name])),
    maps: new Map(catalog.maps.map((map) => [map.id, map])),
    subAreas: new Map(catalog.subAreas.map((subArea) => [subArea.id, subArea])),
    areas: new Map(catalog.areas.map((area) => [area.id, area.name])),
    items: new Map(catalog.items.map((item) => [item.id, item])),
    categories: new Map(catalog.categories.map((category) => [category.id, category.name])),
    series,
    seriesQuestIds: seriesIds,
    questSeries,
  };
}

export function questStartMap(index: CatalogIndex, quest: CatalogQuest): CatalogMap | null {
  for (const start of quest.starts) {
    if (start.mapId !== null) {
      const map = index.maps.get(start.mapId);
      if (map) return map;
    }
  }
  return null;
}

export function questSubAreaId(index: CatalogIndex, quest: CatalogQuest): number | null {
  return questStartMap(index, quest)?.subAreaId ?? null;
}

export function stepSubAreaId(index: CatalogIndex, step: CatalogStep): number | null {
  for (const objectiveId of step.objectiveIds) {
    const objective = index.objectives.get(objectiveId);
    if (objective?.mapId) {
      const map = index.maps.get(objective.mapId);
      if (map) return map.subAreaId;
    }
  }
  const quest = index.quests.get(step.questId);
  return quest ? questSubAreaId(index, quest) : null;
}

export async function loadCatalog(url = "/catalog/catalog.json"): Promise<CatalogIndex> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Catalogue introuvable (${response.status})`);
  return indexCatalog((await response.json()) as Catalog);
}

export function catalogAsset(path: string | null): string | null {
  return path ? `/catalog/${path}` : null;
}
