import type { CatalogIndex } from "../catalog/catalog-index.ts";
import type { RepeatKind } from "../catalog/types.ts";
import type { ProfileData } from "./user-types.ts";

const TUESDAY = 2;
const WEEKLY_RESET_HOUR = 8;

const PARIS_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Paris",
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function parisWallTime(instant: number): Date {
  const parts = Object.fromEntries(PARIS_FORMAT.formatToParts(instant).map((part) => [part.type, Number(part.value)]));
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second));
}

function fromParisWallTime(wall: number): number {
  let instant = wall;
  for (let pass = 0; pass < 2; pass++) instant = wall - (parisWallTime(instant).getTime() - instant);
  return instant;
}

export function hasAutomaticReset(kind: RepeatKind | null | undefined): kind is "daily" | "weekly" {
  return kind === "daily" || kind === "weekly";
}

export function lastReset(kind: "daily" | "weekly", now: string): number {
  const wall = parisWallTime(Math.floor(Date.parse(now) / 1000) * 1000);
  const year = wall.getUTCFullYear();
  const month = wall.getUTCMonth();
  const day = wall.getUTCDate();
  if (kind === "daily") return fromParisWallTime(Date.UTC(year, month, day));
  let daysBack = (wall.getUTCDay() - TUESDAY + 7) % 7;
  if (daysBack === 0 && wall.getUTCHours() < WEEKLY_RESET_HOUR) daysBack = 7;
  return fromParisWallTime(Date.UTC(year, month, day - daysBack, WEEKLY_RESET_HOUR));
}

export function expiredQuestIds(index: CatalogIndex, data: ProfileData, now: string): number[] {
  const limits = { daily: lastReset("daily", now), weekly: lastReset("weekly", now) };
  return [...data.questStates.values()]
    .filter((state) => {
      const kind = index.quests.get(state.questId)?.repeat;
      return state.status === "done" && hasAutomaticReset(kind) && Date.parse(state.updatedAt) < limits[kind];
    })
    .map((state) => state.questId);
}
