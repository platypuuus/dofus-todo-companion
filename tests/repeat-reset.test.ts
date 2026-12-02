import { describe, expect, it } from "vitest";
import { AppStore } from "../src/app/store.ts";
import { lastReset } from "../src/domain/repeat-reset.ts";
import { computeTodo } from "../src/domain/todo.ts";
import { migrate } from "../src/storage/db.ts";
import { Repository } from "../src/storage/repository.ts";
import { mocIndex, readFixture, sqliteDb } from "./helpers.ts";

const iso = (instant: number) => new Date(instant).toISOString();

describe("reset boundaries", () => {
  it("resets daily quests at midnight in Paris, winter and summer", () => {
    expect(iso(lastReset("daily", "2026-12-02T22:59:59.500Z"))).toBe("2026-12-01T23:00:00.000Z");
    expect(iso(lastReset("daily", "2026-12-02T23:00:00.000Z"))).toBe("2026-12-02T23:00:00.000Z");
    expect(iso(lastReset("daily", "2026-07-01T22:00:00.000Z"))).toBe("2026-07-01T22:00:00.000Z");
    expect(iso(lastReset("daily", "2026-03-29T10:00:00.000Z"))).toBe("2026-03-28T23:00:00.000Z");
    expect(iso(lastReset("daily", "2026-10-25T10:00:00.000Z"))).toBe("2026-10-24T22:00:00.000Z");
  });

  it("resets weekly quests on Tuesday at 8 in Paris", () => {
    expect(iso(lastReset("weekly", "2026-12-01T06:59:59.000Z"))).toBe("2026-11-24T07:00:00.000Z");
    expect(iso(lastReset("weekly", "2026-12-01T07:00:00.000Z"))).toBe("2026-12-01T07:00:00.000Z");
    expect(iso(lastReset("weekly", "2026-12-07T12:00:00.000Z"))).toBe("2026-12-01T07:00:00.000Z");
    expect(iso(lastReset("weekly", "2026-03-30T12:00:00.000Z"))).toBe("2026-03-24T07:00:00.000Z");
  });
});

async function createStore(collectorBody: unknown = null) {
  const db = sqliteDb();
  await migrate(db);
  const time = { now: "2026-12-02T20:00:00.000Z" };
  const index = mocIndex();
  const store = new AppStore({
    repository: new Repository(db, () => time.now),
    loadCatalog: async () => index,
    collectorFetch: async () => async () => ({ ok: collectorBody !== null, status: 200, json: async () => collectorBody }),
    today: () => "2000-01-01T00:00:00.000Z",
  });
  await store.init();
  return { store, time, index };
}

describe("automatic reset", () => {
  it("unchecks a finished daily quest and its steps after midnight only", async () => {
    const { store, time } = await createStore();
    await store.setStepDone(900004, 900105, true);
    await store.setQuestDone(900001, true);
    await store.resetExpiredQuests();
    expect(store.getState().data.questStates.get(900004)?.status).toBe("done");
    time.now = "2026-12-02T23:00:01.000Z";
    await store.resetExpiredQuests();
    expect(store.getState().data.questStates.has(900004)).toBe(false);
    expect(store.getState().data.stepStates.has(900105)).toBe(false);
    expect(store.getState().data.questStates.get(900001)?.status).toBe("done");
  });

  it("applies the reset when the application starts", async () => {
    const { store, time } = await createStore();
    await store.setQuestDone(900004, true);
    time.now = "2026-12-05T10:00:00.000Z";
    await store.init();
    expect(store.getState().data.questStates.has(900004)).toBe(false);
  });

  it("keeps a reset quest valid as a prerequisite", async () => {
    const { store, time, index } = await createStore();
    index.quests.get(900003)!.prerequisiteQuestIds = [900004];
    await store.followSeries("moc_series_1");
    const ready = () => computeTodo({ index, data: store.getState().data, level: 200, lastStepId: null }).find((item) => item.questId === 900003)?.ready;
    expect(ready()).toBe(false);
    await store.setQuestDone(900004, true);
    time.now = "2026-12-03T10:00:00.000Z";
    await store.resetExpiredQuests();
    expect(ready()).toBe(true);
  });

  it("does not let the collector check a daily quest again", async () => {
    const { store, time } = await createStore(JSON.parse(readFixture("moc_collector_quests.json")));
    await store.syncCollector();
    await store.linkCollectorCharacter();
    expect(store.getState().data.questStates.has(900004)).toBe(false);
    await store.setQuestDone(900004, true);
    await store.syncCollector();
    expect(store.getState().data.questStates.get(900004)?.status).toBe("done");
    time.now = "2026-12-03T10:00:00.000Z";
    await store.resetExpiredQuests();
    await store.syncCollector();
    expect(store.getState().data.questStates.has(900004)).toBe(false);
  });
});

describe("done once", () => {
  it("survives a reset, a restart and the reopening of a later completion", async () => {
    const { store, time } = await createStore();
    await store.setQuestDone(900004, true);
    time.now = "2026-12-03T10:00:00.000Z";
    await store.resetExpiredQuests();
    expect(store.getState().data.doneOnce.has(900004)).toBe(true);
    await store.setQuestStarted(900004, true);
    await store.setQuestDone(900004, true);
    await store.setQuestDone(900004, false);
    expect(store.getState().data.doneOnce.has(900004)).toBe(true);
  });

  it("is forgotten when the first completion is reopened", async () => {
    const { store } = await createStore();
    await store.setQuestDone(900004, true);
    await store.setQuestDone(900004, false);
    expect(store.getState().data.doneOnce.has(900004)).toBe(false);
  });
});

describe("started prerequisites", () => {
  it.each(["Qa=900004", "(Qa=900004|Qf=900004)"])("unblocks %s when the quest is started or done", async (criterion) => {
    const { store, index } = await createStore();
    Object.assign(index.quests.get(900003)!, { criterion, prerequisiteQuestIds: [900004, 900004] });
    await store.followSeries("moc_series_1");
    const item = () => computeTodo({ index, data: store.getState().data, level: 200, lastStepId: null }).find((entry) => entry.questId === 900003)!;
    expect(item().blockReasons).toEqual([{ kind: "prerequisite", questId: 900004, name: "moc_Quest4", start: true }]);
    await store.setQuestStarted(900004, true);
    expect(item().ready).toBe(true);
    await store.setQuestStarted(900004, false);
    expect(item().ready).toBe(false);
    await store.setQuestDone(900004, true);
    expect(item().ready).toBe(true);
  });

  it("still requires completion when only Qf is asked", async () => {
    const { store, index } = await createStore();
    Object.assign(index.quests.get(900003)!, { criterion: "Qf=900004", prerequisiteQuestIds: [900004] });
    await store.followSeries("moc_series_1");
    await store.setQuestStarted(900004, true);
    const item = computeTodo({ index, data: store.getState().data, level: 200, lastStepId: null }).find((entry) => entry.questId === 900003)!;
    expect(item.ready).toBe(false);
  });
});
