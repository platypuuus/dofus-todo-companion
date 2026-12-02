import { AnimatePresence, motion } from "motion/react";
import { useMemo, useRef } from "react";
import { getStore, useAppState } from "../app/store.ts";
import type { CatalogIndex } from "../catalog/catalog-index.ts";
import { resolveSeries } from "../domain/progress.ts";
import { computeTodo, describeBlock, filterTodo, type TodoItem } from "../domain/todo.ts";
import { CoordsChip, RepeatChip, TodoListButton } from "./common.tsx";
import { emitBurst } from "./effects.tsx";
import { formatTime, stepFocus, zoneName } from "./helpers.ts";
import { CheckIcon, LockIcon, MapPinIcon, ShareIcon, UserIcon, WarnIcon } from "./icons.tsx";

export function useTodo(): TodoItem[] {
  const index = useAppState((state) => state.index)!;
  const data = useAppState((state) => state.data);
  const level = useAppState((state) => state.profile?.characterLevel ?? null);
  const lastStepId = useAppState((state) => state.lastStepId);
  return useMemo(() => computeTodo({ index, data, level, lastStepId }), [index, data, level, lastStepId]);
}

const flyOut = {
  initial: { opacity: 0, y: 18, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, x: 60, y: -50, rotate: 6, scale: 0.85, filter: "blur(2px)" },
};

export function TodoFilterSelects({ items: all }: { items: TodoItem[] }) {
  const store = getStore();
  const index = useAppState((state) => state.index)!;
  const data = useAppState((state) => state.data);
  const filters = useAppState((state) => state.filters);
  const zones = useMemo(() => {
    const ids = [...new Set([...all.map((item) => item.subAreaId), filters.subAreaId].filter((id): id is number => id !== null))];
    return ids.map((id) => ({ id, name: zoneName(index, id) ?? `#${id}` })).sort((a, b) => a.name.localeCompare(b.name));
  }, [all, index, filters.subAreaId]);
  return (
    <>
      <select value={filters.seriesId ?? ""} onChange={(event) => store.setFilters({ seriesId: event.target.value || null })} aria-label="Filtrer par série">
        <option value="">Toutes les séries</option>
        {data.followed.map((followed) => (
          <option key={followed.seriesId} value={followed.seriesId}>
            {resolveSeries(index, data, followed.seriesId)?.name ?? followed.seriesId}
          </option>
        ))}
      </select>
      <select value={filters.subAreaId ?? ""} onChange={(event) => store.setFilters({ subAreaId: event.target.value ? Number(event.target.value) : null })} aria-label="Filtrer par zone">
        <option value="">Toutes les zones</option>
        {zones.map((zone) => (
          <option key={zone.id} value={zone.id}>
            {zone.name}
          </option>
        ))}
      </select>
    </>
  );
}

export function TodoPanel() {
  const store = getStore();
  const index = useAppState((state) => state.index)!;
  const data = useAppState((state) => state.data);
  const filters = useAppState((state) => state.filters);
  const profile = useAppState((state) => state.profile);
  const all = useTodo();
  const visible = filterTodo(all, filters);
  const ready = visible.filter((item) => item.ready).slice(0, 5);
  const blocked = filters.includeBlocked ? visible.filter((item) => !item.ready).slice(0, 8) : [];
  const blockedCount = all.filter((item) => !item.ready).length;
  return (
    <aside className="panel">
      <div className="panel-head">
        <span className="eyebrow">À faire maintenant</span>
        <span className="small muted">{all.filter((item) => item.ready).length} prêtes</span>
      </div>
      <div className="filters">
        <TodoFilterSelects items={all} />
        <button type="button" className={`chip${filters.includeBlocked ? " danger" : ""}`} onClick={() => store.setFilters({ includeBlocked: !filters.includeBlocked })}>
          <LockIcon />
          Bloquées ({blockedCount})
        </button>
      </div>
      <div className="panel-body">
        {profile?.characterLevel === null ? (
          <div className="small muted" style={{ padding: "0 4px 10px" }}>
            Renseigne le niveau du personnage dans Réglages pour lever les blocages de niveau.
          </div>
        ) : null}
        {ready.length === 0 && blocked.length === 0 ? (
          <div className="empty">{data.followed.length === 0 ? "Suis une série pour voir les étapes à faire." : "Rien de prêt avec ces filtres."}</div>
        ) : null}
        <AnimatePresence mode="popLayout" initial={false}>
          {ready.map((item, rank) => (
            <TodoCard key={`${item.questId}-${item.stepId}`} item={item} rank={rank + 1} index={index} />
          ))}
        </AnimatePresence>
        {blocked.length > 0 ? <div className="eyebrow" style={{ margin: "14px 4px 8px", color: "var(--danger)" }}>Bloquées</div> : null}
        <AnimatePresence mode="popLayout" initial={false}>
          {blocked.map((item) => (
            <TodoCard key={`${item.questId}-${item.stepId}`} item={item} rank={null} index={index} />
          ))}
        </AnimatePresence>
      </div>
      <History />
    </aside>
  );
}

function TodoCard({ item, rank, index }: { item: TodoItem; rank: number | null; index: CatalogIndex }) {
  const store = getStore();
  const checkRef = useRef<HTMLButtonElement | null>(null);
  const quest = index.quests.get(item.questId)!;
  const step = index.steps.get(item.stepId)!;
  const focus = stepFocus(index, quest, step);
  const stepNumber = quest.stepIds.indexOf(item.stepId) + 1;
  return (
    <motion.div
      layout
      className={`todo-card${item.ready ? "" : " blocked"}`}
      variants={flyOut}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ type: "spring", stiffness: 340, damping: 30 }}
    >
      <button
        ref={checkRef}
        type="button"
        className="check"
        disabled={!item.ready}
        title="Étape faite"
        onClick={() => {
          emitBurst(checkRef.current);
          void store.setStepDone(item.questId, item.stepId, true);
        }}
      >
        <CheckIcon />
      </button>
      {rank !== null ? <div className="rank">#{rank}</div> : null}
      <div className="todo-quest" onClick={() => store.openQuest(item.questId)} role="button" tabIndex={0} onKeyDown={(event) => event.key === "Enter" && store.openQuest(item.questId)}>
        {quest.name}
      </div>
      <div className="todo-step">
        Étape {stepNumber}/{quest.stepIds.length}
        {step.name && step.name !== quest.name ? ` · ${step.name}` : ""}
      </div>
      {focus.text ? (
        <div className="objective-line">
          <MapPinIcon />
          <span>
            {focus.text}
            {focus.remaining > 0 ? <span className="faint"> (+{focus.remaining})</span> : null}
          </span>
        </div>
      ) : null}
      <div className="todo-meta">
        <TodoListButton quest={quest} compact />
        <RepeatChip quest={quest} />
        {focus.location ? <CoordsChip coords={focus.location.coords} zone={focus.location.zone} /> : null}
        {focus.npc ? (
          <span className="chip">
            <UserIcon />
            {focus.npc}
          </span>
        ) : null}
        {item.sharedCount > 1 ? (
          <span className="chip gold" title={item.seriesIds.map((id) => store.seriesName(id)).join(", ")}>
            <ShareIcon />
            {item.sharedCount} séries
          </span>
        ) : null}
        {item.unverifiedLevel !== null ? (
          <span className="chip warn" title="Niveau du personnage non renseigné dans Réglages">
            <WarnIcon />
            niv. {item.unverifiedLevel} ?
          </span>
        ) : null}
        {item.unverifiedTerms.length > 0 ? (
          <span className="chip" title={`Conditions non vérifiées par l'application : ${item.unverifiedTerms.join(", ")}`}>
            +{item.unverifiedTerms.length} condition{item.unverifiedTerms.length > 1 ? "s" : ""}
          </span>
        ) : null}
      </div>
      {item.blockReasons.map((reason, reasonIndex) => (
        <div key={reasonIndex} className="block-reason">
          {describeBlock(reason)}
        </div>
      ))}
    </motion.div>
  );
}

function History() {
  const history = useAppState((state) => state.data.history);
  if (history.length === 0) return null;
  return (
    <div className="history">
      <div className="eyebrow" style={{ marginBottom: 6 }}>
        Aujourd'hui · {history.length} action{history.length > 1 ? "s" : ""}
      </div>
      <AnimatePresence initial={false}>
        {history.slice(0, 30).map((event) => (
          <motion.div key={event.id} className="history-item" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}>
            <time>{formatTime(event.at)}</time>
            <span>
              {historyVerb(event.kind)} {event.label}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function historyVerb(kind: string): string {
  switch (kind) {
    case "step_done":
      return "✓";
    case "step_undone":
      return "↺";
    case "quest_started":
      return "▶ Commencée :";
    case "quest_done":
      return "★ Terminée :";
    case "quest_undone":
      return "↺ Rouverte :";
    case "series_added":
      return "+ Série suivie :";
    case "series_removed":
      return "− Série retirée :";
    default:
      return "⟳";
  }
}
