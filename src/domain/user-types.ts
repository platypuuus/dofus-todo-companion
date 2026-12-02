export type QuestStatus = "todo" | "in_progress" | "done";
export type StateSource = "collector" | "manual";

export type Profile = {
  id: string;
  name: string;
  characterServer: string | null;
  characterName: string | null;
  characterLevel: number | null;
  createdAt: string;
};

export type FollowedSeries = { profileId: string; seriesId: string; priority: number; addedAt: string };

export type CustomSeries = { id: string; profileId: string; name: string; questIds: number[]; createdAt: string };

export type QuestState = { profileId: string; questId: number; status: QuestStatus; source: StateSource; updatedAt: string };

export type StepState = { profileId: string; stepId: number; doneAt: string };

export type NoteTarget = "quest" | "step" | "series";

export type Note = { profileId: string; targetKind: NoteTarget; targetId: string; text: string; updatedAt: string };

export type HistoryKind = "step_done" | "step_undone" | "quest_started" | "quest_done" | "quest_undone" | "series_added" | "series_removed" | "collector_sync";

export type HistoryEvent = { id: number; profileId: string; at: string; kind: HistoryKind; refId: string; label: string };

export type Settings = {
  animationsEnabled: boolean;
  alwaysOnTop: boolean;
  activeProfileId: string | null;
  miniBounds: { x: number; y: number; width: number; height: number } | null;
  fullBounds: { x: number; y: number; width: number; height: number } | null;
};

export const DEFAULT_SETTINGS: Settings = {
  animationsEnabled: true,
  alwaysOnTop: false,
  activeProfileId: null,
  miniBounds: null,
  fullBounds: null,
};

export type ProfileData = {
  followed: FollowedSeries[];
  customSeries: CustomSeries[];
  questStates: Map<number, QuestState>;
  stepStates: Map<number, StepState>;
  doneOnce: Map<number, string>;
  notes: Map<string, Note>;
  history: HistoryEvent[];
};

export function noteKey(targetKind: NoteTarget, targetId: string | number): string {
  return `${targetKind}:${targetId}`;
}

export function emptyProfileData(): ProfileData {
  return { followed: [], customSeries: [], questStates: new Map(), stepStates: new Map(), doneOnce: new Map(), notes: new Map(), history: [] };
}
