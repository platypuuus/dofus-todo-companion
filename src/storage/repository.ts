import { BACKFILL_DONE_ONCE, type Db, type SqlValue } from "./db.ts";
import {
  DEFAULT_SETTINGS,
  noteKey,
  type CustomSeries,
  type FollowedSeries,
  type HistoryEvent,
  type HistoryKind,
  type Note,
  type NoteTarget,
  type Profile,
  type ProfileData,
  type QuestState,
  type QuestStatus,
  type Settings,
  type StateSource,
  type StepState,
} from "../domain/user-types.ts";

type ProfileRow = { id: string; name: string; character_server: string | null; character_name: string | null; character_level: number | null; created_at: string };

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    name: row.name,
    characterServer: row.character_server,
    characterName: row.character_name,
    characterLevel: row.character_level,
    createdAt: row.created_at,
  };
}

export function newId(): string {
  return globalThis.crypto.randomUUID();
}

export class Repository {
  private readonly db: Db;
  private readonly now: () => string;

  constructor(db: Db, now: () => string = () => new Date().toISOString()) {
    this.db = db;
    this.now = now;
  }

  timestamp(): string {
    return this.now();
  }

  async listProfiles(): Promise<Profile[]> {
    const rows = await this.db.select<ProfileRow>("SELECT * FROM profile ORDER BY created_at");
    return rows.map(toProfile);
  }

  async saveProfile(profile: Profile): Promise<void> {
    await this.db.execute(
      `INSERT INTO profile (id, name, character_server, character_name, character_level, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO UPDATE SET name = excluded.name, character_server = excluded.character_server,
       character_name = excluded.character_name, character_level = excluded.character_level`,
      [profile.id, profile.name, profile.characterServer, profile.characterName, profile.characterLevel, profile.createdAt],
    );
  }

  async createProfile(name: string): Promise<Profile> {
    const profile: Profile = { id: newId(), name, characterServer: null, characterName: null, characterLevel: null, createdAt: this.now() };
    await this.saveProfile(profile);
    return profile;
  }

  async deleteProfile(profileId: string): Promise<void> {
    for (const table of ["followed_series", "custom_series", "quest_state", "quest_done_once", "step_state", "note", "history_event"]) {
      await this.db.execute(`DELETE FROM ${table} WHERE profile_id = $1`, [profileId]);
    }
    await this.db.execute("DELETE FROM profile WHERE id = $1", [profileId]);
  }

  async loadProfileData(profileId: string, historySince: string): Promise<ProfileData> {
    const followed = await this.db.select<{ series_id: string; priority: number; added_at: string }>(
      "SELECT series_id, priority, added_at FROM followed_series WHERE profile_id = $1 ORDER BY added_at",
      [profileId],
    );
    const custom = await this.db.select<{ id: string; name: string; quest_ids: string; created_at: string }>(
      "SELECT id, name, quest_ids, created_at FROM custom_series WHERE profile_id = $1 ORDER BY created_at",
      [profileId],
    );
    const quests = await this.db.select<{ quest_id: number; status: QuestStatus; source: StateSource; updated_at: string }>(
      "SELECT quest_id, status, source, updated_at FROM quest_state WHERE profile_id = $1",
      [profileId],
    );
    const steps = await this.db.select<{ step_id: number; done_at: string }>("SELECT step_id, done_at FROM step_state WHERE profile_id = $1", [profileId]);
    const doneOnce = await this.db.select<{ quest_id: number; first_done_at: string }>("SELECT quest_id, first_done_at FROM quest_done_once WHERE profile_id = $1", [profileId]);
    const notes = await this.db.select<{ target_kind: NoteTarget; target_id: string; text: string; updated_at: string }>(
      "SELECT target_kind, target_id, text, updated_at FROM note WHERE profile_id = $1",
      [profileId],
    );
    const history = await this.db.select<{ id: number; at: string; kind: HistoryKind; ref_id: string; label: string }>(
      "SELECT id, at, kind, ref_id, label FROM history_event WHERE profile_id = $1 AND at >= $2 ORDER BY at DESC, id DESC",
      [profileId, historySince],
    );
    return {
      followed: followed.map((row) => ({ profileId, seriesId: row.series_id, priority: row.priority, addedAt: row.added_at })),
      customSeries: custom.map((row) => ({ id: row.id, profileId, name: row.name, questIds: JSON.parse(row.quest_ids) as number[], createdAt: row.created_at })),
      questStates: new Map(quests.map((row) => [row.quest_id, { profileId, questId: row.quest_id, status: row.status, source: row.source, updatedAt: row.updated_at }])),
      stepStates: new Map(steps.map((row) => [row.step_id, { profileId, stepId: row.step_id, doneAt: row.done_at }])),
      doneOnce: new Map(doneOnce.map((row) => [row.quest_id, row.first_done_at])),
      notes: new Map(notes.map((row) => [noteKey(row.target_kind, row.target_id), { profileId, targetKind: row.target_kind, targetId: row.target_id, text: row.text, updatedAt: row.updated_at }])),
      history: history.map((row) => ({ id: row.id, profileId, at: row.at, kind: row.kind, refId: row.ref_id, label: row.label })),
    };
  }

  async followSeries(profileId: string, seriesId: string, priority = 0): Promise<FollowedSeries> {
    const followed: FollowedSeries = { profileId, seriesId, priority, addedAt: this.now() };
    await this.db.execute(
      "INSERT INTO followed_series (profile_id, series_id, priority, added_at) VALUES ($1, $2, $3, $4) ON CONFLICT (profile_id, series_id) DO NOTHING",
      [profileId, seriesId, priority, followed.addedAt],
    );
    return followed;
  }

  async unfollowSeries(profileId: string, seriesId: string): Promise<void> {
    await this.db.execute("DELETE FROM followed_series WHERE profile_id = $1 AND series_id = $2", [profileId, seriesId]);
  }

  async setSeriesPriority(profileId: string, seriesId: string, priority: number): Promise<void> {
    await this.db.execute("UPDATE followed_series SET priority = $3 WHERE profile_id = $1 AND series_id = $2", [profileId, seriesId, priority]);
  }

  async saveCustomSeries(series: CustomSeries): Promise<void> {
    await this.db.execute(
      `INSERT INTO custom_series (id, profile_id, name, quest_ids, created_at) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET name = excluded.name, quest_ids = excluded.quest_ids`,
      [series.id, series.profileId, series.name, JSON.stringify(series.questIds), series.createdAt],
    );
  }

  async deleteCustomSeries(profileId: string, seriesId: string): Promise<void> {
    await this.db.execute("DELETE FROM custom_series WHERE profile_id = $1 AND id = $2", [profileId, seriesId]);
    await this.unfollowSeries(profileId, seriesId);
  }

  async setQuestState(profileId: string, questId: number, status: QuestStatus, source: StateSource): Promise<QuestState> {
    const state: QuestState = { profileId, questId, status, source, updatedAt: this.now() };
    await this.db.execute(
      `INSERT INTO quest_state (profile_id, quest_id, status, source, updated_at) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (profile_id, quest_id) DO UPDATE SET status = excluded.status, source = excluded.source, updated_at = excluded.updated_at`,
      [profileId, questId, status, source, state.updatedAt],
    );
    if (status === "done") await this.markDoneOnce(profileId, questId, state.updatedAt);
    return state;
  }

  async markDoneOnce(profileId: string, questId: number, at = this.now()): Promise<void> {
    await this.db.execute("INSERT OR IGNORE INTO quest_done_once (profile_id, quest_id, first_done_at) VALUES ($1, $2, $3)", [profileId, questId, at]);
  }

  async clearDoneOnce(profileId: string, questId: number): Promise<void> {
    await this.db.execute("DELETE FROM quest_done_once WHERE profile_id = $1 AND quest_id = $2", [profileId, questId]);
  }

  async backfillDoneOnce(): Promise<void> {
    await this.db.execute(BACKFILL_DONE_ONCE);
  }

  async clearQuestState(profileId: string, questId: number): Promise<void> {
    await this.db.execute("DELETE FROM quest_state WHERE profile_id = $1 AND quest_id = $2", [profileId, questId]);
  }

  async setStepDone(profileId: string, stepId: number, done: boolean): Promise<StepState | null> {
    if (!done) {
      await this.db.execute("DELETE FROM step_state WHERE profile_id = $1 AND step_id = $2", [profileId, stepId]);
      return null;
    }
    const state: StepState = { profileId, stepId, doneAt: this.now() };
    await this.db.execute(
      "INSERT INTO step_state (profile_id, step_id, done_at) VALUES ($1, $2, $3) ON CONFLICT (profile_id, step_id) DO NOTHING",
      [profileId, stepId, state.doneAt],
    );
    return state;
  }

  async saveNote(profileId: string, targetKind: NoteTarget, targetId: string, text: string): Promise<Note | null> {
    if (!text.trim()) {
      await this.db.execute("DELETE FROM note WHERE profile_id = $1 AND target_kind = $2 AND target_id = $3", [profileId, targetKind, targetId]);
      return null;
    }
    const note: Note = { profileId, targetKind, targetId, text, updatedAt: this.now() };
    await this.db.execute(
      `INSERT INTO note (profile_id, target_kind, target_id, text, updated_at) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (profile_id, target_kind, target_id) DO UPDATE SET text = excluded.text, updated_at = excluded.updated_at`,
      [profileId, targetKind, targetId, text, note.updatedAt],
    );
    return note;
  }

  async addHistory(profileId: string, kind: HistoryKind, refId: string, label: string): Promise<HistoryEvent> {
    const at = this.now();
    await this.db.execute("INSERT OR IGNORE INTO history_event (profile_id, at, kind, ref_id, label) VALUES ($1, $2, $3, $4, $5)", [profileId, at, kind, refId, label]);
    const rows = await this.db.select<{ id: number }>("SELECT MAX(id) AS id FROM history_event WHERE profile_id = $1", [profileId]);
    return { id: rows[0]?.id ?? 0, profileId, at, kind, refId, label };
  }

  async loadSettings(): Promise<Settings> {
    const rows = await this.db.select<{ key: string; value: string }>("SELECT key, value FROM setting");
    const settings: Settings = { ...DEFAULT_SETTINGS };
    for (const row of rows) {
      if (row.key in settings) (settings as Record<string, unknown>)[row.key] = JSON.parse(row.value);
    }
    return settings;
  }

  async saveSetting<K extends keyof Settings>(key: K, value: Settings[K]): Promise<void> {
    await this.db.execute(
      "INSERT INTO setting (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
      [key, JSON.stringify(value)],
    );
  }

  async saveCollectorSnapshot(snapshot: { observedAt: string | null; server: string | null; character: string | null; questIds: number[] }): Promise<void> {
    await this.db.execute(
      `INSERT INTO collector_snapshot (id, observed_at, server, character, quest_ids, received_at) VALUES (1, $1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET observed_at = excluded.observed_at, server = excluded.server, character = excluded.character,
       quest_ids = excluded.quest_ids, received_at = excluded.received_at`,
      [snapshot.observedAt, snapshot.server, snapshot.character, JSON.stringify(snapshot.questIds), this.now()],
    );
  }

  async loadAll(table: string, profileId: string | null): Promise<Record<string, SqlValue>[]> {
    if (profileId === null) return this.db.select(`SELECT * FROM ${table}`);
    const column = table === "profile" ? "id" : "profile_id";
    return this.db.select(`SELECT * FROM ${table} WHERE ${column} = $1`, [profileId]);
  }

  async insertRow(table: string, row: Record<string, SqlValue>): Promise<void> {
    const columns = Object.keys(row);
    const placeholders = columns.map((_, index) => `$${index + 1}`);
    await this.db.execute(
      `INSERT OR REPLACE INTO ${table} (${columns.join(", ")}) VALUES (${placeholders.join(", ")})`,
      columns.map((column) => row[column]),
    );
  }
}
