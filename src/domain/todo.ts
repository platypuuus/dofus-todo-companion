import type { CatalogIndex } from "../catalog/catalog-index.ts";
import { stepSubAreaId } from "../catalog/catalog-index.ts";
import { splitUnverified, type CriterionReason } from "./criterion.ts";
import { questCriterion, questPrerequisites } from "./prerequisites.ts";
import { isQuestDone, isQuestStarted, nextStepId, resolveSeriesQuestIds } from "./progress.ts";
import type { ProfileData } from "./user-types.ts";

export type BlockReason =
  | { kind: "prerequisite"; questId: number; name: string; start: boolean }
  | { kind: "level"; required: string };

export type TodoItem = {
  questId: number;
  stepId: number;
  seriesIds: string[];
  sharedCount: number;
  priority: number;
  subAreaId: number | null;
  sameZone: boolean;
  levelGap: number;
  position: number;
  ready: boolean;
  started: boolean;
  blockReasons: BlockReason[];
  unverifiedLevel: number | null;
  unverifiedTerms: string[];
};

export type TodoFilters = { seriesId: string | null; subAreaId: number | null; includeBlocked: boolean };

export const DEFAULT_FILTERS: TodoFilters = { seriesId: null, subAreaId: null, includeBlocked: false };

export type TodoInput = {
  index: CatalogIndex;
  data: ProfileData;
  level: number | null;
  lastStepId: number | null;
};

function questName(index: CatalogIndex, questId: number): string {
  return index.quests.get(questId)?.name ?? `Quête #${questId}`;
}

export function computeTodo({ index, data, level, lastStepId }: TodoInput): TodoItem[] {
  const lastStep = lastStepId !== null ? index.steps.get(lastStepId) : undefined;
  const lastZone = lastStep ? stepSubAreaId(index, lastStep) : null;
  const items = new Map<number, TodoItem>();
  data.followed.forEach((followed) => {
    const questIds = resolveSeriesQuestIds(index, data, followed.seriesId);
    questIds.forEach((questId, position) => {
      const quest = index.quests.get(questId);
      if (!quest || isQuestDone(data, questId)) return;
      const existing = items.get(questId);
      if (existing) {
        existing.seriesIds.push(followed.seriesId);
        existing.sharedCount = existing.seriesIds.length;
        existing.priority = Math.max(existing.priority, followed.priority);
        existing.position = Math.min(existing.position, position);
        return;
      }
      const stepId = nextStepId(data, quest);
      if (stepId === null) return;
      const step = index.steps.get(stepId);
      const started = isQuestStarted(data, quest);
      const blockReasons: BlockReason[] = [];
      let unverifiedLevel: number | null = null;
      let unverifiedTerms: string[] = [];
      if (!started) {
        for (const { questId: prerequisite, start, met } of questPrerequisites(index, data, quest, level)) {
          if (!met) blockReasons.push({ kind: "prerequisite", questId: prerequisite, name: questName(index, prerequisite), start });
        }
        if (level !== null && level < quest.levelMin) {
          blockReasons.push({ kind: "level", required: `${quest.levelMin}` });
        }
        const criterion = questCriterion(index, data, quest, level);
        for (const reason of criterion.reasons as CriterionReason[]) {
          if (criterion.state === "blocked" && reason.kind === "quest") {
            if (!blockReasons.some((existingReason) => existingReason.kind === "prerequisite" && existingReason.questId === reason.questId)) {
              blockReasons.push({ kind: "prerequisite", questId: reason.questId, name: reason.name, start: reason.start });
            }
          } else if (criterion.state === "blocked" && reason.kind === "level") {
            if (!blockReasons.some((existingReason) => existingReason.kind === "level")) {
              blockReasons.push({ kind: "level", required: reason.required });
            }
          }
        }
        const unverified = splitUnverified(
          criterion.reasons.filter((reason) => reason.kind === "unknown"),
          level === null ? quest.levelMin : null,
        );
        unverifiedLevel = unverified.level;
        unverifiedTerms = unverified.terms;
      }
      const subAreaId = step ? stepSubAreaId(index, step) : null;
      const optimal = step?.optimalLevel ?? quest.levelMin;
      items.set(questId, {
        questId,
        stepId,
        seriesIds: [followed.seriesId],
        sharedCount: 1,
        priority: followed.priority,
        subAreaId,
        sameZone: lastZone !== null && subAreaId === lastZone,
        levelGap: level === null ? 0 : Math.abs(optimal - level),
        position,
        ready: blockReasons.length === 0,
        started,
        blockReasons,
        unverifiedLevel,
        unverifiedTerms,
      });
    });
  });
  return [...items.values()].sort(compareTodo);
}

export function compareTodo(a: TodoItem, b: TodoItem): number {
  if (a.ready !== b.ready) return a.ready ? -1 : 1;
  if (a.started !== b.started) return a.started ? -1 : 1;
  if (a.sharedCount !== b.sharedCount) return b.sharedCount - a.sharedCount;
  if (a.priority !== b.priority) return b.priority - a.priority;
  if (a.sameZone !== b.sameZone) return a.sameZone ? -1 : 1;
  if (a.levelGap !== b.levelGap) return a.levelGap - b.levelGap;
  return a.position - b.position;
}

export function filterTodo(items: TodoItem[], filters: TodoFilters): TodoItem[] {
  return items.filter((item) => {
    if (!filters.includeBlocked && !item.ready) return false;
    if (filters.seriesId && !item.seriesIds.includes(filters.seriesId)) return false;
    if (filters.subAreaId !== null && item.subAreaId !== filters.subAreaId) return false;
    return true;
  });
}

export function describeBlock(reason: BlockReason): string {
  switch (reason.kind) {
    case "prerequisite":
      return `${reason.start ? "À commencer" : "Prérequis"} : ${reason.name}`;
    case "level":
      return `Niveau ${reason.required} requis`;
  }
}
