import { describe, expect, it } from "vitest";
import { computeTodo, describeBlock, filterTodo } from "../src/domain/todo.ts";
import { chapterProgress, questProgress, seriesProgress } from "../src/domain/progress.ts";
import type { FollowedSeries, QuestState, StepState } from "../src/domain/user-types.ts";
import { mocIndex, profileData } from "./helpers.ts";

const index = mocIndex();
const followed = (seriesId: string, priority = 0): FollowedSeries => ({ profileId: "moc_profile", seriesId, priority, addedAt: "2026-01-01" });
const questDone = (questId: number): [number, QuestState] => [questId, { profileId: "moc_profile", questId, status: "done", source: "manual", updatedAt: "2026-01-01" }];
const stepDone = (stepId: number): [number, StepState] => [stepId, { profileId: "moc_profile", stepId, doneAt: "2026-01-01" }];

describe("todo", () => {
  it("lists the first open step of each followed quest", () => {
    const data = profileData({ followed: [followed("moc_series_1")] });
    const items = computeTodo({ index, data, level: 5, lastStepId: null });
    expect(items.map((item) => [item.questId, item.stepId, item.ready])).toEqual([
      [900001, 900101, true],
      [900003, 900104, true],
      [900002, 900103, false],
    ]);
    expect(items.find((item) => item.questId === 900003)?.unverifiedTerms).toEqual(["Ps=1"]);
    expect(items.find((item) => item.questId === 900003)?.unverifiedLevel).toBeNull();
  });

  it("explains why a step is blocked", () => {
    const data = profileData({ followed: [followed("moc_series_1")] });
    const blocked = computeTodo({ index, data, level: 5, lastStepId: null }).find((item) => item.questId === 900002)!;
    expect(blocked.blockReasons.map(describeBlock)).toEqual(["Prérequis : moc_Quest1", "Niveau 20 requis"]);
  });

  it("unblocks once prerequisites and level are met", () => {
    const data = profileData({ followed: [followed("moc_series_1")], questStates: new Map([questDone(900001)]) });
    const item = computeTodo({ index, data, level: 20, lastStepId: null }).find((entry) => entry.questId === 900002)!;
    expect(item.ready).toBe(true);
  });

  it("ranks quests shared by several followed series first", () => {
    const data = profileData({
      followed: [followed("moc_series_1"), followed("moc_series_2")],
      questStates: new Map([questDone(900001)]),
    });
    const items = computeTodo({ index, data, level: 20, lastStepId: null });
    expect(items[0].questId).toBe(900002);
    expect(items[0].sharedCount).toBe(2);
  });

  it("uses manual priority then zone of the last checked step", () => {
    const data = profileData({ followed: [followed("moc_series_1"), followed("moc_series_2", 5)] });
    const byPriority = computeTodo({ index, data, level: 5, lastStepId: null });
    expect(byPriority[0].questId).toBe(900004);
    const sameZone = profileData({ followed: [followed("moc_series_1"), followed("moc_series_2")] });
    const items = computeTodo({ index, data: sameZone, level: 5, lastStepId: 900103 });
    expect(items[0].questId).toBe(900004);
    expect(items[0].sameZone).toBe(true);
  });

  it("moves to the next step once a step is checked and filters", () => {
    const data = profileData({ followed: [followed("moc_series_1")], stepStates: new Map([stepDone(900101)]) });
    const items = computeTodo({ index, data, level: 5, lastStepId: 900101 });
    expect(items[0]).toMatchObject({ questId: 900001, stepId: 900102, started: true });
    expect(filterTodo(items, { seriesId: null, subAreaId: null, includeBlocked: false }).map((item) => item.questId)).toEqual([900001, 900003]);
    expect(filterTodo(items, { seriesId: "moc_series_2", subAreaId: null, includeBlocked: true })).toEqual([]);
  });

  it("computes progress", () => {
    const data = profileData({ questStates: new Map([questDone(900001)]), stepStates: new Map([stepDone(900103)]) });
    const quest = index.quests.get(900002)!;
    expect(questProgress(data, quest).ratio).toBe(1);
    expect(seriesProgress(data, index.seriesQuestIds.get("moc_series_1")!)).toEqual({ done: 1, total: 3, ratio: 1 / 3 });
    expect(chapterProgress(data, index.series.get("moc_series_1")!.chapters[1]).total).toBe(1);
    expect(index.questSeries.get(900002)).toEqual(["moc_series_1", "moc_series_2"]);
  });
});
