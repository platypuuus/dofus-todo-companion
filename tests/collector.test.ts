import { describe, expect, it } from "vitest";
import { fetchCollector, matchProfile, parseCollectorResponse, questsToMark } from "../src/collector/collector.ts";
import type { Profile } from "../src/domain/user-types.ts";
import { readFixture } from "./helpers.ts";

const body = JSON.parse(readFixture("moc_collector_quests.json"));
const profile = (patch: Partial<Profile>): Profile => ({
  id: "moc_profile",
  name: "moc_Profile",
  characterServer: null,
  characterName: null,
  characterLevel: null,
  createdAt: "2026-01-01",
  ...patch,
});

describe("collector", () => {
  it("parses the local API response", () => {
    const snapshot = parseCollectorResponse(body);
    expect(snapshot).toEqual({
      server: "moc_Server",
      character: "moc_Character",
      level: null,
      observedAt: "2026-01-01T00:00:00+00:00",
      questIds: [900001, 900004, 999999],
    });
    expect(parseCollectorResponse({ ...body, level: 42 }).level).toBe(42);
    expect(() => parseCollectorResponse({})).toThrow();
  });

  it("matches the profile on server and character", () => {
    const snapshot = parseCollectorResponse(body);
    expect(matchProfile(profile({}), snapshot).kind).toBe("no_character");
    expect(matchProfile(profile({ characterName: "moc_character", characterServer: "moc_Server" }), snapshot).kind).toBe("match");
    expect(matchProfile(profile({ characterName: "moc_Character", characterServer: "moc_OtherServer" }), snapshot).kind).toBe("mismatch");
    expect(matchProfile(profile({ characterName: "moc_Other" }), snapshot).kind).toBe("mismatch");
  });

  it("only marks known quests that are not done yet", () => {
    const snapshot = parseCollectorResponse(body);
    expect(questsToMark(snapshot, new Set([900001, 900004]), (id) => id === 900004)).toEqual([900001]);
  });

  it("fails cleanly when the API does not answer", async () => {
    await expect(fetchCollector(async () => ({ ok: false, status: 500, json: async () => ({}) }))).rejects.toThrow("500");
    const ok = await fetchCollector(async () => ({ ok: true, status: 200, json: async () => body }));
    expect(ok.questIds).toHaveLength(3);
  });
});
