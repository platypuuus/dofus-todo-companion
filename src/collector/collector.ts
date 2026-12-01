import type { Profile } from "../domain/user-types.ts";

export const COLLECTOR_URL = "http://127.0.0.1:8000/api/connected-character";

export type CollectorSnapshot = {
  server: string | null;
  character: string | null;
  level: number | null;
  observedAt: string | null;
  questIds: number[];
};

export type CollectorMatch =
  | { kind: "no_character" }
  | { kind: "match" }
  | { kind: "mismatch"; server: string | null; character: string | null };

export type FetchLike = (url: string, init?: { signal?: AbortSignal }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export function parseCollectorResponse(body: unknown): CollectorSnapshot {
  if (!body || typeof body !== "object") throw new Error("Réponse du collecteur illisible");
  const data = body as {
    server?: { name?: unknown } | string | null;
    character?: unknown;
    level?: unknown;
    observed_at?: unknown;
    quests?: unknown;
  };
  if (!Array.isArray(data.quests)) throw new Error("Réponse du collecteur sans liste de quêtes");
  const server = typeof data.server === "string" ? data.server : typeof data.server?.name === "string" ? data.server.name : null;
  const questIds = data.quests
    .map((quest) => (quest && typeof quest === "object" ? (quest as { quest_id?: unknown }).quest_id : undefined))
    .filter((id): id is number => typeof id === "number" && Number.isInteger(id));
  return {
    server,
    character: typeof data.character === "string" ? data.character : null,
    level: typeof data.level === "number" && Number.isInteger(data.level) ? data.level : null,
    observedAt: typeof data.observed_at === "string" ? data.observed_at : null,
    questIds: [...new Set(questIds)],
  };
}

export async function fetchCollector(fetchImpl: FetchLike, timeoutMs = 3000): Promise<CollectorSnapshot> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(COLLECTOR_URL, { signal: controller.signal });
    if (!response.ok) throw new Error(`Collecteur : réponse ${response.status}`);
    return parseCollectorResponse(await response.json());
  } finally {
    clearTimeout(timer);
  }
}

function same(a: string | null, b: string | null): boolean {
  return (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();
}

export function matchProfile(profile: Profile, snapshot: CollectorSnapshot): CollectorMatch {
  if (!profile.characterName) return { kind: "no_character" };
  const serverOk = !profile.characterServer || same(profile.characterServer, snapshot.server);
  if (serverOk && same(profile.characterName, snapshot.character)) return { kind: "match" };
  return { kind: "mismatch", server: snapshot.server, character: snapshot.character };
}

export function questsToMark(snapshot: CollectorSnapshot, knownQuestIds: Set<number>, alreadyDone: (questId: number) => boolean): number[] {
  return snapshot.questIds.filter((id) => knownQuestIds.has(id) && !alreadyDone(id));
}
