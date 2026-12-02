import { useSyncExternalStore } from "react";
import type { CatalogIndex } from "../catalog/catalog-index.ts";
import { fetchCollector, matchProfile, questsToMark, type CollectorSnapshot, type FetchLike } from "../collector/collector.ts";
import { isQuestDone, isQuestStarted, pinnedQuestIds, REPEATABLE_SERIES_NAME, repeatableSeriesId, TODO_LIST_NAME, todoListId, todoListQuestIds, wasQuestDone } from "../domain/progress.ts";
import { expiredQuestIds, hasAutomaticReset } from "../domain/repeat-reset.ts";
import { DEFAULT_FILTERS, type TodoFilters } from "../domain/todo.ts";
import {
  DEFAULT_SETTINGS,
  emptyProfileData,
  noteKey,
  type CustomSeries,
  type NoteTarget,
  type Profile,
  type ProfileData,
  type Settings,
} from "../domain/user-types.ts";
import { exportData, importData, parseExport } from "../storage/export-import.ts";
import { newId, type Repository } from "../storage/repository.ts";

export type Screen = "home" | "catalog" | "settings";

export type CollectorState =
  | { kind: "idle" }
  | { kind: "offline"; message: string; at: string }
  | { kind: "ok"; at: string; marked: number; snapshot: CollectorSnapshot }
  | { kind: "mismatch"; at: string; snapshot: CollectorSnapshot }
  | { kind: "no_character"; at: string; snapshot: CollectorSnapshot };

export type Toast = { id: number; text: string; tone: "info" | "success" | "error" };

export type AppState = {
  status: "loading" | "ready" | "error";
  error: string | null;
  index: CatalogIndex | null;
  profiles: Profile[];
  profile: Profile | null;
  data: ProfileData;
  settings: Settings;
  mode: "full" | "mini";
  screen: Screen;
  selectedSeriesId: string | null;
  openQuestId: number | null;
  filters: TodoFilters;
  lastStepId: number | null;
  collector: CollectorState;
  toasts: Toast[];
};

export type StoreDeps = {
  repository: Repository;
  loadCatalog: () => Promise<CatalogIndex>;
  collectorFetch: () => Promise<FetchLike>;
  today: () => string;
};

export function startOfToday(): string {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
}

export class AppStore {
  private state: AppState = {
    status: "loading",
    error: null,
    index: null,
    profiles: [],
    profile: null,
    data: emptyProfileData(),
    settings: { ...DEFAULT_SETTINGS },
    mode: "full",
    screen: "home",
    selectedSeriesId: null,
    openQuestId: null,
    filters: { ...DEFAULT_FILTERS },
    lastStepId: null,
    collector: { kind: "idle" },
    toasts: [],
  };
  private listeners = new Set<() => void>();
  private toastId = 0;
  private listQueue: Promise<void> = Promise.resolve();
  private readonly deps: StoreDeps;

  constructor(deps: StoreDeps) {
    this.deps = deps;
  }

  getState = (): AppState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private set(patch: Partial<AppState>) {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) listener();
  }

  private get repo(): Repository {
    return this.deps.repository;
  }

  toast(text: string, tone: Toast["tone"] = "info") {
    const id = ++this.toastId;
    this.set({ toasts: [...this.state.toasts, { id, text, tone }] });
    setTimeout(() => this.set({ toasts: this.state.toasts.filter((toast) => toast.id !== id) }), 3500);
  }

  async init(): Promise<void> {
    try {
      const [index, settings, profiles] = await Promise.all([this.deps.loadCatalog(), this.repo.loadSettings(), this.repo.listProfiles()]);
      let list = profiles;
      if (list.length === 0) list = [await this.repo.createProfile("Mon personnage")];
      const active = list.find((profile) => profile.id === settings.activeProfileId) ?? list[0];
      const data = await this.repo.loadProfileData(active.id, this.deps.today());
      this.set({
        status: "ready",
        index,
        settings: { ...settings, activeProfileId: active.id },
        profiles: list,
        profile: active,
        data,
        selectedSeriesId: data.followed[0]?.seriesId ?? null,
      });
      await this.repo.saveSetting("activeProfileId", active.id);
      await this.resetExpiredQuests();
    } catch (error) {
      this.set({ status: "error", error: error instanceof Error ? error.message : String(error) });
    }
  }

  private async reloadData() {
    const profile = this.state.profile;
    if (!profile) return;
    const data = await this.repo.loadProfileData(profile.id, this.deps.today());
    if (this.state.profile?.id === profile.id) this.set({ data });
  }

  selectProfile(profileId: string): Promise<void> {
    return this.enqueue(() => this.activateProfile(profileId));
  }

  private async activateProfile(profileId: string) {
    const profile = this.state.profiles.find((entry) => entry.id === profileId);
    if (!profile) return;
    const data = await this.repo.loadProfileData(profile.id, this.deps.today());
    await this.repo.saveSetting("activeProfileId", profile.id);
    this.set({
      profile,
      data,
      settings: { ...this.state.settings, activeProfileId: profile.id },
      selectedSeriesId: data.followed[0]?.seriesId ?? null,
      openQuestId: null,
      lastStepId: null,
      filters: { ...this.state.filters, seriesId: null, subAreaId: null },
      collector: { kind: "idle" },
    });
    await this.resetExpiredQuests();
    void this.syncCollector();
  }

  async createProfile(name: string) {
    const profile = await this.repo.createProfile(name.trim() || "Nouveau profil");
    this.set({ profiles: [...this.state.profiles, profile] });
    await this.selectProfile(profile.id);
  }

  async updateProfile(patch: Partial<Omit<Profile, "id" | "createdAt">>) {
    const profile = this.state.profile;
    if (!profile) return;
    const next = { ...profile, ...patch };
    await this.repo.saveProfile(next);
    this.set({ profile: next, profiles: this.state.profiles.map((entry) => (entry.id === next.id ? next : entry)) });
  }

  async deleteProfile(profileId: string) {
    if (this.state.profiles.length <= 1) {
      this.toast("Il faut garder au moins un profil", "error");
      return;
    }
    await this.repo.deleteProfile(profileId);
    const profiles = this.state.profiles.filter((entry) => entry.id !== profileId);
    this.set({ profiles });
    if (this.state.profile?.id === profileId) await this.selectProfile(profiles[0].id);
  }

  async followSeries(seriesId: string) {
    const profile = this.state.profile;
    if (!profile || this.state.data.followed.some((entry) => entry.seriesId === seriesId)) return;
    await this.repo.followSeries(profile.id, seriesId);
    await this.repo.addHistory(profile.id, "series_added", seriesId, this.seriesName(seriesId));
    await this.reloadData();
    if (!this.state.selectedSeriesId) this.set({ selectedSeriesId: seriesId });
  }

  async unfollowSeries(seriesId: string) {
    const profile = this.state.profile;
    if (!profile) return;
    await this.repo.unfollowSeries(profile.id, seriesId);
    if (this.state.filters.seriesId === seriesId) this.setFilters({ seriesId: null });
    await this.repo.addHistory(profile.id, "series_removed", seriesId, this.seriesName(seriesId));
    await this.reloadData();
    if (this.state.selectedSeriesId === seriesId) this.set({ selectedSeriesId: this.state.data.followed[0]?.seriesId ?? null });
  }

  async setSeriesPriority(seriesId: string, priority: number) {
    const profile = this.state.profile;
    if (!profile) return;
    await this.repo.setSeriesPriority(profile.id, seriesId, priority);
    await this.reloadData();
  }

  async saveCustomSeries(input: { id?: string; name: string; questIds: number[] }): Promise<string | null> {
    const profile = this.state.profile;
    if (!profile) return null;
    const existing = input.id ? this.state.data.customSeries.find((entry) => entry.id === input.id) : undefined;
    const series: CustomSeries = {
      id: existing?.id ?? `custom:${newId()}`,
      profileId: profile.id,
      name: input.name.trim() || "Série personnelle",
      questIds: [...new Set(input.questIds)],
      createdAt: existing?.createdAt ?? this.repo.timestamp(),
    };
    await this.repo.saveCustomSeries(series);
    if (!existing) await this.repo.followSeries(profile.id, series.id);
    await this.reloadData();
    return series.id;
  }

  async deleteCustomSeries(seriesId: string) {
    const profile = this.state.profile;
    if (!profile) return;
    await this.repo.deleteCustomSeries(profile.id, seriesId);
    if (this.state.filters.seriesId === seriesId) this.setFilters({ seriesId: null });
    await this.reloadData();
    if (this.state.selectedSeriesId === seriesId) this.set({ selectedSeriesId: this.state.data.followed[0]?.seriesId ?? null });
  }

  setQuestPinned(questId: number, pinned: boolean): Promise<void> {
    return this.enqueue(async () => {
      const profile = this.state.profile;
      if (!profile || (pinned && !this.state.index?.quests.get(questId)?.repeat)) return;
      await this.updateAutomaticSeries(repeatableSeriesId(profile.id), REPEATABLE_SERIES_NAME, pinnedQuestIds(this.state.data), questId, pinned);
    });
  }

  setQuestInTodoList(questId: number, included: boolean): Promise<void> {
    return this.enqueue(async () => {
      const profile = this.state.profile;
      if (!profile || !this.state.index?.quests.has(questId)) return;
      await this.updateAutomaticSeries(todoListId(profile.id), TODO_LIST_NAME, todoListQuestIds(this.state.data), questId, included);
    });
  }

  private enqueue(task: () => Promise<void>): Promise<void> {
    const result = this.listQueue.then(task);
    this.listQueue = result.catch(() => undefined);
    return result;
  }

  private async updateAutomaticSeries(seriesId: string, name: string, current: number[], questId: number, included: boolean) {
    const profile = this.state.profile;
    if (!profile || current.includes(questId) === included) return;
    const questIds = included ? [...current, questId] : current.filter((id) => id !== questId);
    if (questIds.length === 0) {
      await this.deleteCustomSeries(seriesId);
      return;
    }
    await this.repo.saveCustomSeries({ id: seriesId, profileId: profile.id, name, questIds, createdAt: this.repo.timestamp() });
    await this.repo.followSeries(profile.id, seriesId);
    await this.reloadData();
    if (!this.state.selectedSeriesId) this.set({ selectedSeriesId: seriesId });
  }

  seriesName(seriesId: string): string {
    return this.state.index?.series.get(seriesId)?.name ?? this.state.data.customSeries.find((entry) => entry.id === seriesId)?.name ?? seriesId;
  }

  private questName(questId: number): string {
    return this.state.index?.quests.get(questId)?.name ?? `Quête #${questId}`;
  }

  async setStepDone(questId: number, stepId: number, done: boolean) {
    const profile = this.state.profile;
    const index = this.state.index;
    if (!profile || !index) return;
    const quest = index.quests.get(questId);
    if (!quest) return;
    if (done) {
      await this.repo.setStepDone(profile.id, stepId, true);
      const step = index.steps.get(stepId);
      await this.repo.addHistory(profile.id, "step_done", String(stepId), `${quest.name} — ${step?.name || "étape"}`);
      const allDone = quest.stepIds.every((id) => id === stepId || this.state.data.stepStates.has(id));
      if (allDone) {
        await this.repo.setQuestState(profile.id, questId, "done", "manual");
        await this.repo.addHistory(profile.id, "quest_done", String(questId), quest.name);
        this.toast(`Quête terminée : ${quest.name}`, "success");
      } else if (this.state.data.questStates.get(questId)?.status !== "in_progress") {
        await this.repo.setQuestState(profile.id, questId, "in_progress", "manual");
      }
      this.set({ lastStepId: stepId });
    } else {
      await this.repo.setStepDone(profile.id, stepId, false);
      await this.repo.addHistory(profile.id, "step_undone", String(stepId), quest.name);
      if (isQuestDone(this.state.data, questId)) {
        await this.forgetFirstCompletion(profile.id, questId);
        await this.repo.setQuestState(profile.id, questId, "in_progress", "manual");
      }
    }
    await this.reloadData();
  }

  private async forgetFirstCompletion(profileId: string, questId: number) {
    const { questStates, doneOnce } = this.state.data;
    const state = questStates.get(questId);
    if (state?.status === "done" && doneOnce.get(questId) === state.updatedAt) await this.repo.clearDoneOnce(profileId, questId);
  }

  async setQuestStarted(questId: number, started: boolean) {
    const { profile, index, data } = this.state;
    const quest = index?.quests.get(questId);
    if (!profile || !quest || isQuestDone(data, questId) || isQuestStarted(data, quest) === started) return;
    if (started) {
      await this.repo.setQuestState(profile.id, questId, "in_progress", "manual");
      await this.repo.addHistory(profile.id, "quest_started", String(questId), quest.name);
    } else {
      if (quest.stepIds.some((id) => data.stepStates.has(id))) return;
      await this.repo.clearQuestState(profile.id, questId);
    }
    await this.reloadData();
  }

  async setQuestDone(questId: number, done: boolean) {
    const profile = this.state.profile;
    if (!profile) return;
    if (done) {
      await this.repo.setQuestState(profile.id, questId, "done", "manual");
      await this.repo.addHistory(profile.id, "quest_done", String(questId), this.questName(questId));
    } else {
      const quest = this.state.index?.quests.get(questId);
      await this.forgetFirstCompletion(profile.id, questId);
      const started = quest?.stepIds.some((id) => this.state.data.stepStates.has(id));
      if (started) await this.repo.setQuestState(profile.id, questId, "in_progress", "manual");
      else await this.repo.clearQuestState(profile.id, questId);
      await this.repo.addHistory(profile.id, "quest_undone", String(questId), this.questName(questId));
    }
    await this.reloadData();
  }

  async resetExpiredQuests() {
    const { profile, index, data } = this.state;
    if (!profile || !index) return;
    const expired = expiredQuestIds(index, data, this.repo.timestamp());
    if (expired.length === 0) return;
    for (const questId of expired) {
      for (const stepId of index.quests.get(questId)?.stepIds ?? []) await this.repo.setStepDone(profile.id, stepId, false);
      await this.repo.clearQuestState(profile.id, questId);
    }
    await this.reloadData();
  }

  async saveNote(targetKind: NoteTarget, targetId: string, text: string) {
    const profile = this.state.profile;
    if (!profile) return;
    const current = this.state.data.notes.get(noteKey(targetKind, targetId))?.text ?? "";
    if (current === text) return;
    await this.repo.saveNote(profile.id, targetKind, targetId, text);
    await this.reloadData();
  }

  async syncCollector(): Promise<void> {
    const profile = this.state.profile;
    const index = this.state.index;
    if (!profile || !index) return;
    const at = new Date().toISOString();
    let snapshot: CollectorSnapshot;
    try {
      snapshot = await fetchCollector(await this.deps.collectorFetch());
    } catch (error) {
      const message = error instanceof Error && error.name !== "AbortError" ? error.message : "API locale injoignable";
      this.set({ collector: { kind: "offline", message, at } });
      return;
    }
    await this.repo.saveCollectorSnapshot(snapshot);
    const match = matchProfile(profile, snapshot);
    if (match.kind === "no_character") {
      this.set({ collector: { kind: "no_character", at, snapshot } });
      return;
    }
    if (match.kind === "mismatch") {
      this.set({ collector: { kind: "mismatch", at, snapshot } });
      return;
    }
    const known = new Set(index.quests.keys());
    const resettable = (id: number) => hasAutomaticReset(index.quests.get(id)?.repeat);
    const pending = questsToMark(snapshot, known, (id) => isQuestDone(this.state.data, id));
    const toMark = pending.filter((id) => !resettable(id));
    const doneBefore = pending.filter((id) => resettable(id) && !wasQuestDone(this.state.data, id));
    for (const questId of toMark) await this.repo.setQuestState(profile.id, questId, "done", "collector");
    for (const questId of doneBefore) await this.repo.markDoneOnce(profile.id, questId);
    if (toMark.length > 0) {
      await this.repo.addHistory(profile.id, "collector_sync", String(toMark.length), `${toMark.length} quête(s) cochée(s) par le collecteur`);
    }
    if (toMark.length > 0 || doneBefore.length > 0) await this.reloadData();
    this.set({ collector: { kind: "ok", at, marked: toMark.length, snapshot } });
  }

  async linkCollectorCharacter() {
    const collector = this.state.collector;
    if (collector.kind !== "mismatch" && collector.kind !== "no_character") return;
    const { server, character, level } = collector.snapshot;
    await this.updateProfile({ characterServer: server, characterName: character, ...(level !== null ? { characterLevel: level } : {}) });
    await this.syncCollector();
  }

  async saveSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
    this.set({ settings: { ...this.state.settings, [key]: value } });
    await this.repo.saveSetting(key, value);
  }

  setMode(mode: "full" | "mini") {
    this.set({ mode });
  }

  setScreen(screen: Screen) {
    this.set({ screen, openQuestId: null });
  }

  selectSeries(seriesId: string | null) {
    this.set({ selectedSeriesId: seriesId, screen: "home" });
  }

  openQuest(questId: number | null) {
    this.set({ openQuestId: questId });
  }

  setFilters(patch: Partial<TodoFilters>) {
    this.set({ filters: { ...this.state.filters, ...patch } });
  }

  async exportJson(): Promise<string> {
    const index = this.state.index;
    const file = await exportData(this.repo, index?.catalog.meta.gameVersion ?? "", null);
    return JSON.stringify(file, null, 2);
  }

  async importJson(text: string) {
    try {
      const file = parseExport(text);
      const result = await importData(this.repo, file);
      const profiles = await this.repo.listProfiles();
      this.set({ profiles });
      await this.reloadData();
      await this.resetExpiredQuests();
      this.toast(`Import terminé : ${result.profiles} profil(s), ${result.rows} lignes`, "success");
    } catch (error) {
      this.toast(error instanceof Error ? error.message : String(error), "error");
    }
  }
}

let current: AppStore | null = null;

export function setStore(store: AppStore) {
  current = store;
}

export function getStore(): AppStore {
  if (!current) throw new Error("Store not initialised");
  return current;
}

export function useAppState<T>(selector: (state: AppState) => T): T {
  const store = getStore();
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()));
}
