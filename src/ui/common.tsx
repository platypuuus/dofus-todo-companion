import { AnimatePresence, motion } from "motion/react";
import { getStore, useAppState } from "../app/store.ts";
import type { CatalogQuest, Coords } from "../catalog/types.ts";
import { isQuestDone, isQuestStarted, pinnedQuestIds, todoListQuestIds, wasQuestDone } from "../domain/progress.ts";
import { copyText, openExternal } from "../platform/platform.ts";
import { formatCoords, repeatLabel, travelCommand } from "./helpers.ts";
import { CopyIcon, DoneOnceIcon, ExternalIcon, ListAddIcon, ListCheckIcon, MapPinIcon, PinIcon } from "./icons.tsx";

export function CoordsChip({ coords, zone, compact = false }: { coords: Coords; zone?: string | null; compact?: boolean }) {
  const copy = async () => {
    const command = travelCommand(coords);
    await copyText(command);
    getStore().toast(`Copié : ${command}`, "success");
  };
  return (
    <button type="button" className="chip accent" onClick={copy} title={`Copier ${travelCommand(coords)}`}>
      <MapPinIcon />
      <span className="coords">{formatCoords(coords)}</span>
      {!compact && zone ? <span className="muted">{zone}</span> : null}
      <CopyIcon />
    </button>
  );
}

export function ExternalButton({ url, label, small = false }: { url: string; label: string; small?: boolean }) {
  return (
    <button type="button" className={`btn${small ? " small" : ""}`} onClick={() => void openExternal(url)}>
      <ExternalIcon />
      {label}
    </button>
  );
}

export function RepeatChip({ quest }: { quest: CatalogQuest }) {
  const doneOnce = useAppState((state) => wasQuestDone(state.data, quest.id));
  if (!quest.repeat) return null;
  return (
    <span className="chip repeat" title={doneOnce ? "Déjà faite au moins une fois" : "Jamais faite"}>
      {doneOnce ? (
        <span className="done-once" role="img" aria-label="Déjà faite au moins une fois">
          <DoneOnceIcon />
        </span>
      ) : null}
      {repeatLabel(quest.repeat)}
    </span>
  );
}

export function StartButton({ quest, small = false }: { quest: CatalogQuest; small?: boolean }) {
  const data = useAppState((state) => state.data);
  const started = isQuestStarted(data, quest);
  if (isQuestDone(data, quest.id) || quest.stepIds.some((id) => data.stepStates.has(id))) return null;
  return (
    <button type="button" className={`btn${small ? " small" : ""}`} onClick={() => void getStore().setQuestStarted(quest.id, !started)}>
      {started ? "Annuler le début" : small ? "Commencer" : "Commencer la quête"}
    </button>
  );
}

export function PinButton({ quest, compact = false }: { quest: CatalogQuest; compact?: boolean }) {
  const pinned = useAppState((state) => pinnedQuestIds(state.data).includes(quest.id));
  if (!quest.repeat && !pinned) return null;
  const label = pinned ? "Désépingler" : "Épingler";
  return (
    <button
      type="button"
      className={compact ? `icon-button pin-button${pinned ? " on" : ""}` : "btn"}
      title={label}
      aria-label={`${label} : ${quest.name}`}
      aria-pressed={pinned}
      onClick={() => void getStore().setQuestPinned(quest.id, !pinned)}
    >
      <PinIcon />
      {compact ? null : label}
    </button>
  );
}

export function TodoListButton({ quest, compact = false }: { quest: CatalogQuest; compact?: boolean }) {
  const included = useAppState((state) => todoListQuestIds(state.data).includes(quest.id));
  const label = included ? "Retirer de la TODO liste" : "Ajouter à la TODO liste";
  return (
    <button
      type="button"
      className={compact ? `icon-button pin-button${included ? " on" : ""}` : "btn"}
      title={label}
      aria-label={`${label} : ${quest.name}`}
      aria-pressed={included}
      onClick={() => void getStore().setQuestInTodoList(quest.id, !included)}
    >
      {included ? <ListCheckIcon /> : <ListAddIcon />}
      {compact ? null : label}
    </button>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button type="button" className={`toggle${on ? " on" : ""}`} onClick={() => onChange(!on)} role="switch" aria-checked={on}>
      <span className="track">
        <motion.span className="knob" animate={{ x: on ? 14 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
      </span>
      {label}
    </button>
  );
}

export function Toasts() {
  const toasts = useAppState((state) => state.toasts);
  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            className={`toast ${toast.tone}`}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
          >
            {toast.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
