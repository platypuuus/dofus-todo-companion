import type { CatalogIndex } from "../catalog/catalog-index.ts";
import type { CatalogQuest } from "../catalog/types.ts";
import { evaluateCriterion, type CriterionContext, type CriterionResult } from "./criterion.ts";
import { isQuestStarted, wasQuestDone } from "./progress.ts";
import type { ProfileData } from "./user-types.ts";

export type Prerequisite = { questId: number; start: boolean; met: boolean };

export function wasQuestStarted(index: CatalogIndex, data: ProfileData, questId: number): boolean {
  if (wasQuestDone(data, questId)) return true;
  const quest = index.quests.get(questId);
  return quest ? isQuestStarted(data, quest) : false;
}

export function criterionContext(index: CatalogIndex, data: ProfileData, level: number | null): CriterionContext {
  return {
    level,
    isQuestDone: (id) => wasQuestDone(data, id),
    isQuestStarted: (id) => wasQuestStarted(index, data, id),
    questName: (id) => index.quests.get(id)?.name ?? `Quête #${id}`,
  };
}

export function questCriterion(index: CatalogIndex, data: ProfileData, quest: CatalogQuest, level: number | null): CriterionResult {
  return evaluateCriterion(quest.criterion, criterionContext(index, data, level));
}

export function questPrerequisites(index: CatalogIndex, data: ProfileData, quest: CatalogQuest, level: number | null): Prerequisite[] {
  const criterionOk = questCriterion(index, data, quest, level).state === "ok";
  const startOnly = new Set([...quest.criterion.matchAll(/Qa=(\d+)/g)].map((match) => Number(match[1])));
  return [...new Set(quest.prerequisiteQuestIds)].map((questId) => {
    const start = startOnly.has(questId);
    const met = start ? criterionOk || wasQuestStarted(index, data, questId) : wasQuestDone(data, questId);
    return { questId, start, met };
  });
}

export function isQuestBlocked(index: CatalogIndex, data: ProfileData, quest: CatalogQuest, level: number | null): boolean {
  return questPrerequisites(index, data, quest, level).some((prerequisite) => !prerequisite.met);
}
