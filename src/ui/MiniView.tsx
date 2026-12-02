import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { getStore, useAppState } from "../app/store.ts";
import { toggleMini } from "../app/window-mode.ts";
import type { CatalogIndex } from "../catalog/catalog-index.ts";
import type { CatalogQuest } from "../catalog/types.ts";
import { isQuestDone, isStepDone, nextStepId, questProgress, resolveSeries } from "../domain/progress.ts";
import { filterTodo, type TodoItem } from "../domain/todo.ts";
import { closeWindow } from "../platform/platform.ts";
import { CoordsChip, ExternalButton, PinButton, RepeatChip, StartButton, TodoListButton } from "./common.tsx";
import { emitBurst } from "./effects.tsx";
import { duffusLinkFor, objectiveLocation, questStartLocation, stepFocus, stepObjectives } from "./helpers.ts";
import { BackIcon, CheckIcon, CloseIcon, ExpandIcon, UserIcon } from "./icons.tsx";
import { collectorLabel, onDragStart } from "./TitleBar.tsx";
import { TodoFilterSelects, useTodo } from "./TodoPanel.tsx";

const slide = { type: "spring", stiffness: 380, damping: 34 } as const;

export function MiniView() {
  const collector = useAppState((state) => state.collector);
  const profile = useAppState((state) => state.profile);
  const openQuestId = useAppState((state) => state.openQuestId);
  const index = useAppState((state) => state.index);
  const openQuest = openQuestId !== null ? index?.quests.get(openQuestId) : undefined;
  const filters = useAppState((state) => state.filters);
  const all = useTodo();
  const items = filterTodo(all, { ...filters, includeBlocked: false }).slice(0, 3);
  const label = collectorLabel(collector);
  return (
    <div className="mini">
      <header className="titlebar" onMouseDown={onDragStart}>
        {openQuest ? (
          <button type="button" className="icon-button" onClick={() => getStore().openQuest(null)} title="Retour à la liste (Échap)">
            <BackIcon />
          </button>
        ) : null}
        <div className="drag">
          <span className={`dot ${label.tone}`} title={label.text} />
          <span className="eyebrow" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {openQuest ? "Quête" : "À faire"} · {profile?.name}
          </span>
        </div>
        <button type="button" className="icon-button" onClick={() => void toggleMini()} title="Vue complète (Ctrl+Alt+D)">
          <ExpandIcon />
        </button>
        <button type="button" className="icon-button close" onClick={() => void closeWindow()} title="Fermer">
          <CloseIcon />
        </button>
      </header>
      {openQuest ? null : (
        <div className="filters">
          <TodoFilterSelects items={all} />
        </div>
      )}
      <AnimatePresence mode="wait" initial={false}>
        {openQuest && index ? (
          <motion.div
            key={`quest-${openQuest.id}`}
            className="mini-list"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={slide}
          >
            <MiniQuest quest={openQuest} index={index} />
          </motion.div>
        ) : (
          <motion.div key="list" className="mini-list" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={slide}>
            <AnimatePresence mode="popLayout" initial={false}>
              {items.map((item) => (
                <MiniCard key={`${item.questId}-${item.stepId}`} item={item} />
              ))}
            </AnimatePresence>
            {items.length === 0 ? <div className="empty small">{filters.seriesId || filters.subAreaId !== null ? "Rien de prêt avec ces filtres." : "Aucune étape prête."}</div> : null}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MiniCard({ item }: { item: TodoItem }) {
  const store = getStore();
  const index = useAppState((state) => state.index)!;
  const ref = useRef<HTMLButtonElement | null>(null);
  const quest = index.quests.get(item.questId)!;
  const step = index.steps.get(item.stepId)!;
  const focus = stepFocus(index, quest, step);
  return (
    <motion.div
      layout
      className="mini-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 40, y: -30, rotate: 5, scale: 0.85 }}
      transition={{ type: "spring", stiffness: 360, damping: 30 }}
    >
      <button
        ref={ref}
        type="button"
        className="check"
        title="Étape faite"
        onClick={() => {
          emitBurst(ref.current);
          void store.setStepDone(item.questId, item.stepId, true);
        }}
      >
        <CheckIcon />
      </button>
      <div className="mini-open" role="button" tabIndex={0} title="Lire la quête" onClick={() => store.openQuest(item.questId)} onKeyDown={(event) => event.key === "Enter" && store.openQuest(item.questId)}>
        <div className="q">{quest.name}</div>
        <div className="s">{focus.text || step.name}</div>
        <div className="chips" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
          {focus.location ? <CoordsChip coords={focus.location.coords} compact /> : null}
          {focus.npc ? <span className="chip">{focus.npc}</span> : null}
          <TodoListButton quest={quest} compact />
        </div>
      </div>
    </motion.div>
  );
}

function MiniQuest({ quest, index }: { quest: CatalogQuest; index: CatalogIndex }) {
  const data = useAppState((state) => state.data);
  const selectedSeriesId = useAppState((state) => state.selectedSeriesId);
  const current = nextStepId(data, quest);
  const [expanded, setExpanded] = useState<number | null>(current);
  const progress = questProgress(data, quest);
  const series = selectedSeriesId ? resolveSeries(index, data, selectedSeriesId) : null;
  const duffus = duffusLinkFor(index, quest, series);
  const start = questStartLocation(index, quest);
  return (
    <div className="mini-quest">
      <div className="q">{quest.name}</div>
      <div className="small faint">
        Niv. {quest.levelMin} · {isQuestDone(data, quest.id) ? "terminée" : `${progress.done}/${progress.total} étapes`}
      </div>
      <div className="chips">
        <RepeatChip quest={quest} />
        <PinButton quest={quest} compact />
        <TodoListButton quest={quest} compact />
        <StartButton quest={quest} small />
        {start?.npc ? (
          <span className="chip">
            <UserIcon />
            {start.npc}
          </span>
        ) : null}
        {start?.map ? <CoordsChip coords={start.coords} compact /> : null}
        {duffus ? <ExternalButton url={duffus.url} label="Duffus" small /> : null}
      </div>
      {quest.stepIds.map((stepId, position) => (
        <MiniStep
          key={stepId}
          quest={quest}
          stepId={stepId}
          position={position}
          index={index}
          open={expanded === stepId}
          current={current === stepId}
          onToggle={() => setExpanded(expanded === stepId ? null : stepId)}
        />
      ))}
    </div>
  );
}

type MiniStepProps = {
  quest: CatalogQuest;
  stepId: number;
  position: number;
  index: CatalogIndex;
  open: boolean;
  current: boolean;
  onToggle: () => void;
};

function MiniStep({ quest, stepId, position, index, open, current, onToggle }: MiniStepProps) {
  const store = getStore();
  const data = useAppState((state) => state.data);
  const ref = useRef<HTMLButtonElement | null>(null);
  const step = index.steps.get(stepId);
  if (!step) return null;
  const done = isStepDone(data, quest.id, stepId);
  const objectives = stepObjectives(index, step);
  return (
    <motion.div layout className={`mini-step${done ? " done" : ""}${current ? " current" : ""}`}>
      <div className="mini-step-head">
        <button
          ref={ref}
          type="button"
          className={`check${done ? " on" : ""}`}
          title={done ? "Décocher l'étape" : "Cocher l'étape"}
          onClick={() => {
            if (!done) emitBurst(ref.current);
            void store.setStepDone(quest.id, stepId, !done);
          }}
        >
          <CheckIcon />
        </button>
        <button type="button" className="mini-step-title" onClick={onToggle} aria-expanded={open}>
          {position + 1}. {step.name || quest.name}
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            className="mini-step-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {step.description ? <div className="desc">{step.description}</div> : null}
            {objectives.map((objective) => {
              const location = objectiveLocation(index, objective);
              return (
                <div key={objective.id} className="mini-objective">
                  <span>{objective.text}</span>
                  {location ? <CoordsChip coords={location.coords} compact /> : null}
                </div>
              );
            })}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}
