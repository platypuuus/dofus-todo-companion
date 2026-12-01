import { AnimatePresence, motion } from "motion/react";
import { useRef } from "react";
import { getStore, useAppState } from "../app/store.ts";
import { toggleMini } from "../app/window-mode.ts";
import { closeWindow } from "../platform/platform.ts";
import { CoordsChip } from "./common.tsx";
import { emitBurst } from "./effects.tsx";
import { stepFocus } from "./helpers.ts";
import { CheckIcon, CloseIcon, ExpandIcon } from "./icons.tsx";
import { collectorLabel, onDragStart } from "./TitleBar.tsx";
import { useTodo } from "./TodoPanel.tsx";
import type { TodoItem } from "../domain/todo.ts";

export function MiniView() {
  const collector = useAppState((state) => state.collector);
  const profile = useAppState((state) => state.profile);
  const items = useTodo()
    .filter((item) => item.ready)
    .slice(0, 3);
  const label = collectorLabel(collector);
  return (
    <div className="mini">
      <header className="titlebar" onMouseDown={onDragStart}>
        <div className="drag">
          <span className={`dot ${label.tone}`} title={label.text} />
          <span className="eyebrow" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            À faire · {profile?.name}
          </span>
        </div>
        <button type="button" className="icon-button" onClick={() => void toggleMini()} title="Vue complète (Ctrl+Alt+D)">
          <ExpandIcon />
        </button>
        <button type="button" className="icon-button close" onClick={() => void closeWindow()} title="Fermer">
          <CloseIcon />
        </button>
      </header>
      <div className="mini-list">
        <AnimatePresence mode="popLayout" initial={false}>
          {items.map((item) => (
            <MiniCard key={`${item.questId}-${item.stepId}`} item={item} />
          ))}
        </AnimatePresence>
        {items.length === 0 ? <div className="empty small">Aucune étape prête.</div> : null}
      </div>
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
      <div style={{ minWidth: 0 }}>
        <div className="q" title={quest.name}>
          {quest.name}
        </div>
        <div className="s" title={focus.text}>
          {focus.text || step.name}
        </div>
        <div className="chips">
          {focus.location ? <CoordsChip coords={focus.location.coords} compact /> : null}
          {focus.npc ? <span className="chip">{focus.npc}</span> : null}
        </div>
      </div>
    </motion.div>
  );
}
