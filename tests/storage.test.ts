import { describe, expect, it } from "vitest";
import { migrate, MIGRATIONS } from "../src/storage/db.ts";
import { Repository } from "../src/storage/repository.ts";
import { exportData, importData, parseExport } from "../src/storage/export-import.ts";
import { clock, sqliteDb } from "./helpers.ts";

async function repository() {
  const db = sqliteDb();
  await migrate(db);
  return { db, repo: new Repository(db, clock()) };
}

describe("storage", () => {
  it("migrates once", async () => {
    const db = sqliteDb();
    expect(await migrate(db)).toBe(MIGRATIONS.length);
    expect(await migrate(db)).toBe(MIGRATIONS.length);
  });

  it("stores profiles, followed series and states", async () => {
    const { repo } = await repository();
    const profile = await repo.createProfile("moc_Profile1");
    await repo.saveProfile({ ...profile, characterName: "moc_Character", characterServer: "moc_Server", characterLevel: 42 });
    await repo.followSeries(profile.id, "moc_series_1");
    await repo.followSeries(profile.id, "moc_series_1");
    await repo.setSeriesPriority(profile.id, "moc_series_1", 3);
    await repo.setQuestState(profile.id, 900001, "done", "collector");
    await repo.setStepDone(profile.id, 900103, true);
    await repo.saveNote(profile.id, "quest", "900001", "moc_Note");
    await repo.addHistory(profile.id, "step_done", "900103", "moc_Label");
    await repo.saveCustomSeries({ id: "custom:moc_1", profileId: profile.id, name: "moc_Custom", questIds: [900001, 900004], createdAt: "2026-01-01" });

    const [stored] = await repo.listProfiles();
    expect(stored).toMatchObject({ name: "moc_Profile1", characterName: "moc_Character", characterLevel: 42 });
    const data = await repo.loadProfileData(profile.id, "2000-01-01");
    expect(data.followed).toHaveLength(1);
    expect(data.followed[0].priority).toBe(3);
    expect(data.questStates.get(900001)?.source).toBe("collector");
    expect(data.stepStates.has(900103)).toBe(true);
    expect(data.notes.get("quest:900001")?.text).toBe("moc_Note");
    expect(data.history[0]).toMatchObject({ kind: "step_done", label: "moc_Label" });
    expect(data.customSeries[0].questIds).toEqual([900001, 900004]);

    await repo.setStepDone(profile.id, 900103, false);
    await repo.saveNote(profile.id, "quest", "900001", "  ");
    const after = await repo.loadProfileData(profile.id, "2000-01-01");
    expect(after.stepStates.size).toBe(0);
    expect(after.notes.size).toBe(0);
  });

  it("keeps settings", async () => {
    const { repo } = await repository();
    await repo.saveSetting("animationsEnabled", false);
    await repo.saveSetting("miniBounds", { x: 1, y: 2, width: 320, height: 260 });
    const settings = await repo.loadSettings();
    expect(settings.animationsEnabled).toBe(false);
    expect(settings.miniBounds).toEqual({ x: 1, y: 2, width: 320, height: 260 });
    expect(settings.alwaysOnTop).toBe(false);
  });

  it("round-trips an export", async () => {
    const { repo } = await repository();
    const profile = await repo.createProfile("moc_Profile1");
    await repo.followSeries(profile.id, "moc_series_1");
    await repo.setQuestState(profile.id, 900001, "done", "manual");
    await repo.addHistory(profile.id, "quest_done", "900001", "moc_Quest1");
    const file = await exportData(repo, "moc_0.0.0", null);
    const text = JSON.stringify(file);

    const target = await repository();
    const result = await importData(target.repo, parseExport(text));
    expect(result.profiles).toBe(1);
    await importData(target.repo, parseExport(text));
    const data = await target.repo.loadProfileData(profile.id, "2000-01-01");
    expect(data.questStates.get(900001)?.status).toBe("done");
    expect(data.history).toHaveLength(1);
    expect(await target.repo.listProfiles()).toHaveLength(1);
  });

  it("rejects unknown files", () => {
    expect(() => parseExport('{"app":"moc_other"}')).toThrow();
  });
});
