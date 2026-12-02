import { describe, expect, it } from "vitest";
import { AppStore } from "../src/app/store.ts";
import { migrate } from "../src/storage/db.ts";
import { Repository } from "../src/storage/repository.ts";
import { clock, mocIndex, readFixture, sqliteDb } from "./helpers.ts";

async function createStore(collectorBody: unknown | null) {
  const db = sqliteDb();
  await migrate(db);
  const store = new AppStore({
    repository: new Repository(db, clock()),
    loadCatalog: async () => mocIndex(),
    collectorFetch: async () => async () =>
      collectorBody === null ? Promise.reject(new Error("moc_offline")) : { ok: true, status: 200, json: async () => collectorBody },
    today: () => "2000-01-01T00:00:00.000Z",
  });
  await store.init();
  return store;
}

describe("app store", () => {
  it("creates a default profile and follows series", async () => {
    const store = await createStore(null);
    expect(store.getState().status).toBe("ready");
    expect(store.getState().profiles).toHaveLength(1);
    await store.followSeries("moc_series_1");
    expect(store.getState().data.followed.map((entry) => entry.seriesId)).toEqual(["moc_series_1"]);
    expect(store.getState().selectedSeriesId).toBe("moc_series_1");
  });

  it("completes a quest when its last step is checked and reopens it", async () => {
    const store = await createStore(null);
    await store.setStepDone(900001, 900101, true);
    expect(store.getState().data.questStates.get(900001)?.status).toBe("in_progress");
    await store.setStepDone(900001, 900102, true);
    expect(store.getState().data.questStates.get(900001)?.status).toBe("done");
    await store.setStepDone(900001, 900102, false);
    expect(store.getState().data.questStates.get(900001)?.status).toBe("in_progress");
    expect(store.getState().data.history.map((event) => event.kind)).toContain("quest_done");
  });

  it("keeps working when the collector is offline", async () => {
    const store = await createStore(null);
    await store.syncCollector();
    expect(store.getState().collector.kind).toBe("offline");
  });

  it("only applies the collector to the matching profile", async () => {
    const store = await createStore(JSON.parse(readFixture("moc_collector_quests.json")));
    await store.syncCollector();
    expect(store.getState().collector.kind).toBe("no_character");
    expect(store.getState().data.questStates.size).toBe(0);
    await store.linkCollectorCharacter();
    expect(store.getState().profile).toMatchObject({ characterServer: "moc_Server", characterName: "moc_Character" });
    expect(store.getState().collector).toMatchObject({ kind: "ok", marked: 1 });
    expect(store.getState().data.questStates.has(900004)).toBe(false);
    expect(store.getState().data.doneOnce.has(900004)).toBe(true);
    await store.createProfile("moc_Other");
    await store.syncCollector();
    expect(store.getState().collector.kind).toBe("no_character");
    expect(store.getState().data.questStates.size).toBe(0);
  });

  it("pins repeatable quests into their own series", async () => {
    const store = await createStore(null);
    const profileId = store.getState().profile!.id;
    const seriesId = `repeatable:${profileId}`;
    await store.setQuestPinned(900001, true);
    expect(store.getState().data.followed).toHaveLength(0);
    await store.setQuestPinned(900004, true);
    expect(store.getState().data.followed.map((entry) => entry.seriesId)).toEqual([seriesId]);
    expect(store.getState().data.customSeries[0].questIds).toEqual([900004]);
    const other = await createStore(null);
    await other.importJson(await store.exportJson());
    await other.selectProfile(profileId);
    expect(other.getState().data.customSeries[0].questIds).toEqual([900004]);
    await store.createProfile("moc_Other");
    expect(store.getState().data.customSeries).toHaveLength(0);
    await store.setQuestPinned(900004, true);
    await store.setQuestPinned(900004, false);
    expect(store.getState().data.followed).toHaveLength(0);
    expect(store.getState().data.customSeries).toHaveLength(0);
    expect(store.getState().selectedSeriesId).toBeNull();
  });

  it("adds any quest to the TODO list series, even with rapid clicks", async () => {
    const store = await createStore(null);
    const seriesId = `todolist:${store.getState().profile!.id}`;
    await Promise.all([store.setQuestInTodoList(900001, true), store.setQuestInTodoList(900004, true), store.setQuestPinned(900004, true)]);
    const list = () => store.getState().data.customSeries.find((entry) => entry.id === seriesId);
    expect(list()).toMatchObject({ name: "TODO liste", questIds: [900001, 900004] });
    expect(store.getState().data.followed).toHaveLength(2);
    store.setFilters({ seriesId, subAreaId: 900501 });
    await Promise.all([store.setQuestInTodoList(900001, false), store.setQuestInTodoList(900004, false)]);
    expect(list()).toBeUndefined();
    expect(store.getState().filters.seriesId).toBeNull();
    expect(store.getState().data.followed).toHaveLength(1);
    await store.createProfile("moc_Other");
    expect(store.getState().filters.subAreaId).toBeNull();
  });

  it("exports and imports", async () => {
    const store = await createStore(null);
    await store.setQuestDone(900004, true);
    const text = await store.exportJson();
    const other = await createStore(null);
    await other.importJson(text);
    expect(other.getState().profiles).toHaveLength(2);
  });
});
