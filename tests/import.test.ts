import { describe, expect, it } from "vitest";
import { repeatKind, buildCatalog, markerIds, renderObjectiveText, type RawData } from "../tools/import/lib/build.ts";
import { duffusSlugFromName, normalizeName } from "../tools/import/lib/normalize.ts";
import { parseSeriesIcons } from "../tools/import/lib/parse-series-icons.ts";
import { parseDuffusGuides } from "../tools/import/lib/parse-duffus.ts";
import { parseNowelPage } from "../tools/import/lib/parse-nowel.ts";
import { readFixture } from "./helpers.ts";

describe("normalize", () => {
  it("builds Duffus-style slugs", () => {
    expect(duffusSlugFromName("moc Œuf d'été — Ça !")).toBe("moc-oeuf-dete-ca");
    expect(normalizeName("  moc_Label.  ")).toBe("moc label");
  });
});

describe("objective text", () => {
  it("replaces markers with names", () => {
    const text = renderObjectiveText("moc {npc,1} {monster,2} {item,3} {map,4::moc_Room} {subarea,5} {alteration,6}", {
      npc: () => "moc_Npc",
      monster: () => undefined,
      item: () => "moc_Item",
      map: () => ({ id: 4, posX: 3, posY: -2, subAreaId: 5 }),
      subArea: () => "moc_SubArea",
    });
    expect(text).toBe("moc moc_Npc monstre #2 moc_Item moc_Room [3,-2] moc_SubArea {alteration,6}");
    expect(markerIds("{npc,7} {npc,8}", "npc")).toEqual([7, 8]);
  });
});

describe("source readings", () => {
  it("parses a Duffus reading", () => {
    const reading = parseDuffusGuides(readFixture("moc_duffus_guide.txt"));
    expect(reading.readAt).toBe("2026-01-01");
    expect(reading.guides).toHaveLength(1);
    const [guide] = reading.guides;
    expect(guide).toMatchObject({ slug: "moc-guide", title: "moc_Guide", dofusLabel: "moc_Dofus" });
    expect(guide.chapters.map((chapter) => chapter.entries.length)).toEqual([2, 2]);
    expect(guide.chapters[1].entries[1]).toEqual({ kind: "label", label: "moc_Step One" });
  });

  it("parses the Nowel page layout", () => {
    const reading = parseNowelPage(readFixture("moc_nowel.html"));
    expect(reading.banner).toBe("Zone ouverte, jusqu'au 01 janvier 2099");
    expect(reading.chapters.map((chapter) => chapter.title)).toEqual(["Liste des quêtes moc", "moc_Section1"]);
    expect(reading.chapters[1].entries).toEqual([
      { label: "moc_Quest Two", url: "https://www.dofuspourlesnoobs.com/moc-quest-two.html" },
      { label: "moc_Step One", url: "https://www.dofuspourlesnoobs.com/moc-step-one.html" },
    ]);
  });
});

describe("catalog build", () => {
  const raw = JSON.parse(readFixture("moc_raw_dofusdb.json")) as RawData;
  const { catalog, report } = buildCatalog({
    raw,
    duffus: parseDuffusGuides(readFixture("moc_duffus_guide.txt")),
    nowel: { ...parseNowelPage(readFixture("moc_nowel.html")), url: "https://www.dofuspourlesnoobs.com/moc.html", readAt: "2026-01-01" },
    builtAt: "2026-01-01",
    mapImage: (id) => `maps/${id}.webp`,
    seriesIcons: parseSeriesIcons(
      ["#READ 2026-01-01", "duffus:moc-guide|https://moc.test/moc_guide.png|https://moc.test", "nowel:ile-de-nowel|https://moc.test/moc_nowel.png|https://moc.test"].join("\n"),
    ),
  });

  it("attaches local series icons without replacing a Dofus icon", () => {
    expect(catalog.series.find((series) => series.id === "duffus:moc-guide")).toMatchObject({ icon: null, iconSource: null });
    expect(catalog.series.find((series) => series.kind === "nowel_page")).toMatchObject({
      icon: "series/nowel-ile-de-nowel.webp",
      iconSource: "https://moc.test/moc_nowel.png",
    });
    expect(catalog.series.find((series) => series.kind === "dofusdb_category")?.icon).toBeNull();
  });

  it("keeps quests, steps and rendered objectives", () => {
    expect(catalog.quests.map((quest) => quest.duffusSlug)).toEqual(["moc-quest-one", "moc-quest-two"]);
    expect(catalog.objectives[0]).toMatchObject({ text: "moc_Talk moc_Npc", npcIds: [700301], coords: { x: 4, y: -5 }, mapId: 700401 });
    expect(catalog.maps).toEqual([{ id: 700401, x: 4, y: -5, subAreaId: 700501, name: "moc_Map", image: "maps/700401.webp" }]);
  });

  it("matches guide slugs, labels and step names", () => {
    const guide = catalog.series.find((series) => series.id === "duffus:moc-guide")!;
    expect(guide.dofusItemId).toBe(700701);
    expect(guide.chapters[0].entries).toEqual([{ questId: 700001 }, { label: "moc_Missing", url: "https://duffus.fr/quete/moc-missing" }]);
    expect(guide.chapters[1].entries).toEqual([{ questId: 700002 }, { questId: 700001 }]);
    expect(catalog.duffusPages).toEqual([700001]);
    expect(report.duffusSlugs).toEqual({ total: 2, matched: 1, ambiguous: 0, missing: 1 });
    const nowel = catalog.series.find((series) => series.kind === "nowel_page")!;
    expect(nowel.chapters[1].entries).toEqual([{ questId: 700002 }, { questId: 700001 }]);
    expect(catalog.unmatched.map((entry) => entry.label)).toEqual(["moc_Missing", "moc_Absent"]);
  });

  it("builds category and achievement series", () => {
    expect(catalog.series.find((series) => series.id === "category:700")?.chapters[0].entries).toEqual([{ questId: 700001 }, { questId: 700002 }]);
    const achievement = catalog.series.find((series) => series.id === "achievement:700801")!;
    expect(achievement.parentLabel).toBe("moc_AchievementParent › moc_AchievementChild");
    expect(achievement.chapters[0].entries).toEqual([{ questId: 700002 }]);
    expect(report.achievementSeries).toBe(1);
    expect(achievement.icon).toBe("series/achievement-1.webp");
  });
});

describe("repeat kinds", () => {
  it("maps every known repeat type and rejects the others", () => {
    expect([undefined, 0, 1, 2, 3, -1].map(repeatKind)).toEqual([null, null, "daily", "weekly", "almanax", "special"]);
    expect(() => repeatKind(99)).toThrow();
  });
});
