import type { CatalogIndex } from "../catalog/catalog-index.ts";
import type { CatalogQuest, CatalogSeries, SeriesChapter } from "../catalog/types.ts";
import { isQuestEntry } from "../catalog/types.ts";
import type { CustomSeries, ProfileData } from "./user-types.ts";

export type Progress = { done: number; total: number; ratio: number };

function ratio(done: number, total: number): Progress {
  return { done, total, ratio: total === 0 ? 0 : done / total };
}

export function isQuestDone(data: ProfileData, questId: number): boolean {
  return data.questStates.get(questId)?.status === "done";
}

export function wasQuestDone(data: ProfileData, questId: number): boolean {
  return isQuestDone(data, questId) || data.doneOnce.has(questId);
}

export function isStepDone(data: ProfileData, questId: number, stepId: number): boolean {
  return isQuestDone(data, questId) || data.stepStates.has(stepId);
}

export function questProgress(data: ProfileData, quest: CatalogQuest): Progress {
  if (isQuestDone(data, quest.id)) return ratio(quest.stepIds.length || 1, quest.stepIds.length || 1);
  const done = quest.stepIds.filter((stepId) => data.stepStates.has(stepId)).length;
  return ratio(done, quest.stepIds.length);
}

export function isQuestStarted(data: ProfileData, quest: CatalogQuest): boolean {
  const state = data.questStates.get(quest.id);
  if (state && state.status !== "todo") return true;
  return quest.stepIds.some((stepId) => data.stepStates.has(stepId));
}

export function nextStepId(data: ProfileData, quest: CatalogQuest): number | null {
  if (isQuestDone(data, quest.id)) return null;
  return quest.stepIds.find((stepId) => !data.stepStates.has(stepId)) ?? null;
}

export function chapterProgress(data: ProfileData, chapter: SeriesChapter): Progress {
  const questIds = chapter.entries.filter(isQuestEntry).map((entry) => entry.questId);
  return ratio(questIds.filter((id) => isQuestDone(data, id)).length, questIds.length);
}

export function seriesProgress(data: ProfileData, questIds: number[]): Progress {
  return ratio(questIds.filter((id) => isQuestDone(data, id)).length, questIds.length);
}

export function customSeriesAsCatalog(custom: CustomSeries): CatalogSeries {
  return {
    id: custom.id,
    kind: "dofusdb_category",
    name: custom.name,
    sourceUrl: null,
    dofusItemId: null,
    icon: null,
    iconSource: null,
    parentLabel: "Séries personnelles",
    chapters: [{ title: custom.name, group: null, entries: custom.questIds.map((questId) => ({ questId })) }],
  };
}

export const REPEATABLE_SERIES_NAME = "Quêtes répétables";

const REPEATABLE_SERIES_PREFIX = "repeatable:";

export function repeatableSeriesId(profileId: string): string {
  return `${REPEATABLE_SERIES_PREFIX}${profileId}`;
}

export function isRepeatableSeries(seriesId: string): boolean {
  return seriesId.startsWith(REPEATABLE_SERIES_PREFIX);
}

export const TODO_LIST_NAME = "TODO liste";

const TODO_LIST_PREFIX = "todolist:";

export function todoListId(profileId: string): string {
  return `${TODO_LIST_PREFIX}${profileId}`;
}

export function isTodoList(seriesId: string): boolean {
  return seriesId.startsWith(TODO_LIST_PREFIX);
}

export function isAutomaticSeries(seriesId: string): boolean {
  return isRepeatableSeries(seriesId) || isTodoList(seriesId);
}

export function todoListQuestIds(data: ProfileData): number[] {
  return data.customSeries.find((entry) => isTodoList(entry.id))?.questIds ?? [];
}

export function pinnedQuestIds(data: ProfileData): number[] {
  return data.customSeries.find((entry) => isRepeatableSeries(entry.id))?.questIds ?? [];
}

export function resolveSeries(index: CatalogIndex, data: ProfileData, seriesId: string): CatalogSeries | null {
  const fromCatalog = index.series.get(seriesId);
  if (fromCatalog) return fromCatalog;
  const custom = data.customSeries.find((entry) => entry.id === seriesId);
  return custom ? customSeriesAsCatalog(custom) : null;
}

export function resolveSeriesQuestIds(index: CatalogIndex, data: ProfileData, seriesId: string): number[] {
  const fromCatalog = index.seriesQuestIds.get(seriesId);
  if (fromCatalog) return fromCatalog;
  const custom = data.customSeries.find((entry) => entry.id === seriesId);
  return custom ? [...new Set(custom.questIds)] : [];
}

export function sharedSeriesIds(index: CatalogIndex, data: ProfileData, questId: number): string[] {
  return data.followed
    .map((followed) => followed.seriesId)
    .filter((seriesId) => resolveSeriesQuestIds(index, data, seriesId).includes(questId));
}
