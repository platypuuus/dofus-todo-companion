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
    expect(store.getState().collector).toMatchObject({ kind: "ok", marked: 2 });
    expect(store.getState().data.questStates.get(900004)?.source).toBe("collector");
    await store.createProfile("moc_Other");
    await store.syncCollector();
    expect(store.getState().collector.kind).toBe("no_character");
    expect(store.getState().data.questStates.size).toBe(0);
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
