import type { CatalogIndex } from "../catalog/catalog-index.ts";
import { catalogAsset, questStartMap } from "../catalog/catalog-index.ts";
import { isRepeatableSeries, isTodoList } from "../domain/progress.ts";
import type { CatalogMap, CatalogObjective, CatalogQuest, CatalogSeries, CatalogStep, Coords, RepeatKind } from "../catalog/types.ts";

export type Location = { coords: Coords; map: CatalogMap | null; zone: string | null };

export function zoneName(index: CatalogIndex, subAreaId: number | null | undefined): string | null {
  if (subAreaId === null || subAreaId === undefined) return null;
  return index.subAreas.get(subAreaId)?.name || null;
}

export function objectiveLocation(index: CatalogIndex, objective: CatalogObjective): Location | null {
  const map = objective.mapId ? index.maps.get(objective.mapId) ?? null : null;
  const coords = objective.coords ?? (map ? { x: map.x, y: map.y } : null);
  if (!coords) return null;
  return { coords, map, zone: zoneName(index, map?.subAreaId) };
}

export function stepObjectives(index: CatalogIndex, step: CatalogStep): CatalogObjective[] {
  return step.objectiveIds.map((id) => index.objectives.get(id)).filter((objective): objective is CatalogObjective => Boolean(objective));
}

export function questStartLocation(index: CatalogIndex, quest: CatalogQuest): (Location & { npc: string | null }) | null {
  const map = questStartMap(index, quest);
  const npcId = quest.starts.find((start) => start.npcId !== null)?.npcId ?? null;
  const npc = npcId !== null ? index.npcs.get(npcId) ?? null : null;
  if (!map) return npc ? { coords: { x: 0, y: 0 }, map: null, zone: null, npc } : null;
  return { coords: { x: map.x, y: map.y }, map, zone: zoneName(index, map.subAreaId), npc };
}

export function stepFocus(index: CatalogIndex, quest: CatalogQuest, step: CatalogStep) {
  const objectives = stepObjectives(index, step);
  const first = objectives[0] ?? null;
  const located = objectives.find((objective) => objectiveLocation(index, objective));
  const location = located ? objectiveLocation(index, located) : null;
  const isFirstStep = quest.stepIds[0] === step.id;
  const start = isFirstStep ? questStartLocation(index, quest) : null;
  return {
    text: first?.text ?? step.description ?? "",
    location: location ?? (start && start.map ? start : null),
    npc: start?.npc ?? (first && first.npcIds[0] !== undefined ? index.npcs.get(first.npcIds[0]) ?? null : null),
    remaining: Math.max(0, objectives.length - 1),
  };
}

export function formatCoords(coords: Coords): string {
  return `[${coords.x},${coords.y}]`;
}

export function travelCommand(coords: Coords): string {
  return `/travel ${coords.x},${coords.y}`;
}

export function duffusQuestUrl(index: CatalogIndex, quest: CatalogQuest): string | null {
  return index.catalog.duffusPages.includes(quest.id) ? `https://duffus.fr/quete/${quest.duffusSlug}` : null;
}

export function duffusLinkFor(index: CatalogIndex, quest: CatalogQuest, series: CatalogSeries | null): { url: string; label: string } | null {
  const direct = duffusQuestUrl(index, quest);
  if (direct) return { url: direct, label: "Voir sur Duffus" };
  if (series?.kind === "duffus_guide" && series.sourceUrl) return { url: series.sourceUrl, label: "Voir le guide Duffus" };
  return null;
}

export function mapImage(map: CatalogMap | null): string | null {
  return map ? catalogAsset(map.image) : null;
}

export function dofusIcon(index: CatalogIndex, series: CatalogSeries | null): string | null {
  if (!series) return null;
  if (series.dofusItemId !== null) {
    const icon = catalogAsset(index.items.get(series.dofusItemId)?.icon ?? null);
    if (icon) return icon;
  }
  return catalogAsset(series.icon);
}

export function seriesKindLabel(series: CatalogSeries): string {
  switch (series.kind) {
    case "duffus_guide":
      return "Guide Duffus";
    case "nowel_page":
      return "dofuspourlesnoobs.com";
    case "achievement":
      return "Succès DofusDB";
    case "dofusdb_category":
      if (isRepeatableSeries(series.id)) return "Quêtes épinglées";
      if (isTodoList(series.id)) return "Liste personnelle";
      return series.id.startsWith("custom:") ? "Série personnelle" : "Catégorie DofusDB";
  }
}

const REPEAT_LABELS: Record<RepeatKind, string> = {
  daily: "journalière",
  weekly: "hebdomadaire",
  almanax: "Almanax",
  special: "délai spécial",
};

export function repeatLabel(kind: RepeatKind): string {
  return REPEAT_LABELS[kind];
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}
