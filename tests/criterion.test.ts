import { describe, expect, it } from "vitest";
import { splitUnverified, evaluateCriterion, parseCriterion } from "../src/domain/criterion.ts";

const done = new Set([900001]);
const context = (level: number | null) => ({
  level,
  isQuestDone: (id: number) => done.has(id),
  isQuestStarted: (id: number) => done.has(id),
  questName: (id: number) => `moc_Quest${id}`,
});

describe("criterion", () => {
  it("accepts an empty criterion", () => {
    expect(evaluateCriterion("", context(1)).state).toBe("ok");
    expect(parseCriterion("")).toBeNull();
  });

  it("evaluates level and finished quests", () => {
    expect(evaluateCriterion("Qf=900001&PL>19", context(20)).state).toBe("ok");
    const blocked = evaluateCriterion("Qf=900002&PL>19", context(5));
    expect(blocked.state).toBe("blocked");
    expect(blocked.reasons).toEqual([
      { kind: "quest", questId: 900002, name: "moc_Quest900002", start: false },
      { kind: "level", required: "20" },
    ]);
  });

  it("reports unknown terms without blocking", () => {
    const result = evaluateCriterion("Ps=1&PL>1", context(10));
    expect(result.state).toBe("unknown");
    expect(result.reasons).toEqual([{ kind: "unknown", term: "Ps=1" }]);
  });

  it("handles alternatives and parentheses", () => {
    expect(evaluateCriterion("(Qf=900002|Qf=900001)&PL>1", context(2)).state).toBe("ok");
    expect(evaluateCriterion("(Qf=900002|Qf=900003)", context(2)).state).toBe("blocked");
    expect(evaluateCriterion("Qf=900002|Ps=1", context(2)).state).toBe("unknown");
  });

  it("treats an unknown level as unverified", () => {
    expect(evaluateCriterion("PL>9", context(null)).state).toBe("unknown");
  });

  it("groups unverified conditions into one level and distinct codes", () => {
    const result = evaluateCriterion("PL>58&(Ps=1&Pa>18|Ps=2&Pa>18)", context(null));
    expect(splitUnverified(result.reasons, 55)).toEqual({ level: 59, terms: ["Ps=1", "Pa>18", "Ps=2"] });
    expect(splitUnverified(result.reasons, 60).level).toBe(60);
  });
});
