export type Coords = { x: number; y: number };

export type RepeatKind = "daily" | "weekly" | "almanax" | "special";

export type CatalogQuest = {
  id: number;
  name: string;
  slug: string;
  duffusSlug: string;
  categoryId: number;
  levelMin: number;
  levelMax: number;
  isEvent: boolean;
  isDungeon: boolean;
  repeat: RepeatKind | null;
  prerequisiteQuestIds: number[];
  criterion: string;
  starts: { npcId: number | null; mapId: number | null }[];
  stepIds: number[];
};

export type CatalogStep = {
  id: number;
  questId: number;
  order: number;
  name: string;
  description: string;
  optimalLevel: number;
  objectiveIds: number[];
};

export type CatalogObjective = {
  id: number;
  stepId: number;
  typeId: number;
  text: string;
  mapId: number | null;
  coords: Coords | null;
  npcIds: number[];
};

export type CatalogMap = { id: number; x: number; y: number; subAreaId: number; name: string | null; image: string | null };

export type CatalogSubArea = { id: number; name: string; areaId: number };

export type CatalogItem = { id: number; name: string; icon: string | null };

export type SeriesKind = "duffus_guide" | "dofusdb_category" | "achievement" | "nowel_page";

export type SeriesEntry = { questId: number } | { label: string; url: string | null };

export type SeriesChapter = { title: string; group: string | null; entries: SeriesEntry[] };

export type CatalogSeries = {
  id: string;
  kind: SeriesKind;
  name: string;
  sourceUrl: string | null;
  dofusItemId: number | null;
  icon: string | null;
  iconSource: string | null;
  parentLabel: string | null;
  chapters: SeriesChapter[];
};

export type UnmatchedEntry = { seriesId: string; chapter: string; label: string; reason: string; url: string | null };

export type CatalogMeta = {
  gameVersion: string;
  builtAt: string;
  sources: { name: string; url: string; readAt: string | null }[];
  counts: Record<string, number>;
};

export type Catalog = {
  meta: CatalogMeta;
  quests: CatalogQuest[];
  steps: CatalogStep[];
  objectives: CatalogObjective[];
  npcs: { id: number; name: string }[];
  maps: CatalogMap[];
  subAreas: CatalogSubArea[];
  areas: { id: number; name: string }[];
  items: CatalogItem[];
  categories: { id: number; name: string; order: number }[];
  series: CatalogSeries[];
  duffusPages: number[];
  unmatched: UnmatchedEntry[];
};

export function isQuestEntry(entry: SeriesEntry): entry is { questId: number } {
  return "questId" in entry;
}
