import { AnimatePresence, motion } from "motion/react";
import { useRef } from "react";
import { getStore, useAppState } from "../app/store.ts";
import type { CatalogIndex } from "../catalog/catalog-index.ts";
import type { CatalogQuest } from "../catalog/types.ts";
import { splitUnverified } from "../domain/criterion.ts";
import { questCriterion, questPrerequisites } from "../domain/prerequisites.ts";
import { isQuestDone, isStepDone, questProgress, resolveSeries, sharedSeriesIds } from "../domain/progress.ts";
import { noteKey, type ProfileData } from "../domain/user-types.ts";
import { CoordsChip, ExternalButton, PinButton, RepeatChip, StartButton, TodoListButton } from "./common.tsx";
import { emitBurst, ProgressRing } from "./effects.tsx";
import { duffusLinkFor, mapImage, objectiveLocation, questStartLocation, stepObjectives } from "./helpers.ts";
import { CheckIcon, CloseIcon, UserIcon } from "./icons.tsx";

export function QuestSheet() {
  const store = getStore();
  const questId = useAppState((state) => state.openQuestId);
  const index = useAppState((state) => state.index);
  const data = useAppState((state) => state.data);
  const quest = questId !== null ? index?.quests.get(questId) : undefined;
  return (
    <AnimatePresence>
      {quest && index ? (
        <>
          <motion.div key="overlay" className="sheet-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => store.openQuest(null)} />
          <motion.div
            key="sheet"
            className="sheet"
            role="dialog"
            aria-label={quest.name}
            initial={{ x: 80, opacity: 0, scale: 0.98 }}
            animate={{ x: 0, opacity: 1, scale: 1 }}
            exit={{ x: 80, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
          >
            <SheetContent quest={quest} index={index} data={data} />
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
}

function SheetContent({ quest, index, data }: { quest: CatalogQuest; index: CatalogIndex; data: ProfileData }) {
  const store = getStore();
  const level = useAppState((state) => state.profile?.characterLevel ?? null);
  const selectedSeriesId = useAppState((state) => state.selectedSeriesId);
  const done = isQuestDone(data, quest.id);
  const progress = questProgress(data, quest);
  const start = questStartLocation(index, quest);
  const series = selectedSeriesId ? resolveSeries(index, data, selectedSeriesId) : null;
  const duffus = duffusLinkFor(index, quest, series);
  const memberOf = sharedSeriesIds(index, data, quest.id);
  const criterion = questCriterion(index, data, quest, level);
  const prerequisites = questPrerequisites(index, data, quest, level);
  const unverified = splitUnverified(criterion.reasons, level === null ? quest.levelMin : null);
  const source = data.questStates.get(quest.id)?.source;
  const note = data.notes.get(noteKey("quest", quest.id))?.text ?? "";
  return (
    <>
      <div className="sheet-head">
        <button type="button" className="icon-button close-sheet" onClick={() => store.openQuest(null)} title="Fermer">
          <CloseIcon />
        </button>
        <div className="eyebrow">
          Quête · Niv. {quest.levelMin}
          {quest.levelMax !== quest.levelMin ? `–${quest.levelMax}` : ""} · {index.categories.get(quest.categoryId) ?? ""}
        </div>
        <div className="row" style={{ alignItems: "center", flexWrap: "nowrap" }}>
          <ProgressRing ratio={progress.ratio} size={42} stroke={4}>
            <div className="ring-label">{done ? <CheckIcon /> : `${progress.done}/${progress.total}`}</div>
          </ProgressRing>
          <h2>{quest.name}</h2>
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          <button type="button" className={`btn${done ? "" : " primary"}`} onClick={() => void store.setQuestDone(quest.id, !done)}>
            <CheckIcon />
            {done ? "Rouvrir la quête" : "Marquer terminée"}
          </button>
          {duffus ? <ExternalButton url={duffus.url} label={duffus.label} /> : null}
          {done && source === "collector" ? <span className="chip accent">cochée par le collecteur</span> : null}
          <StartButton quest={quest} />
          <TodoListButton quest={quest} />
          <PinButton quest={quest} />
          <RepeatChip quest={quest} />
          {quest.isEvent ? <span className="chip gold">événement</span> : null}
        </div>
        {memberOf.length > 1 ? (
          <div className="small muted" style={{ marginTop: 8 }}>
            Partagée entre : {memberOf.map((id) => store.seriesName(id)).join(", ")}
          </div>
        ) : null}
      </div>
      <div className="sheet-body">
        {criterion.state !== "ok" || unverified.level !== null || quest.prerequisiteQuestIds.length > 0 ? (
          <>
            <div className="eyebrow section-title" style={{ marginTop: 0 }}>Conditions</div>
            {prerequisites.map(({ questId: id, start: startOnly, met }) => (
              <button type="button" key={id} className="row small" style={{ marginBottom: 4 }} onClick={() => store.openQuest(id)}>
                <span className={`status-icon${met ? " done" : " blocked"}`} style={{ width: 18, height: 18 }}>
                  {met ? <CheckIcon /> : null}
                </span>
                <span>{startOnly ? "À commencer" : "Prérequis"} : {index.quests.get(id)?.name ?? `#${id}`}</span>
              </button>
            ))}
            {criterion.state === "blocked"
              ? criterion.reasons
                  .filter((reason) => reason.kind === "level")
                  .map((reason, reasonIndex) => (
                    <div key={reasonIndex} className="small" style={{ color: "var(--danger)" }}>
                      Niveau {reason.required} requis
                    </div>
                  ))
              : null}
            {unverified.level !== null ? (
              <div className="small" style={{ color: "var(--warn)" }}>
                Niveau {unverified.level} requis, non vérifié : niveau du personnage absent des Réglages
              </div>
            ) : null}
            {unverified.terms.length > 0 ? (
              <details className="small muted">
                <summary>
                  {unverified.terms.length} autre{unverified.terms.length > 1 ? "s" : ""} condition{unverified.terms.length > 1 ? "s" : ""} non vérifiée{unverified.terms.length > 1 ? "s" : ""} par l'application
                </summary>
                <code>{unverified.terms.join(" · ")}</code>
              </details>
            ) : null}
          </>
        ) : null}
        {start && (start.map || start.npc) ? (
          <>
            <div className="eyebrow section-title">Départ</div>
            <div className="start-card">
              <div className="map-thumb">
                {mapImage(start.map) ? <img src={mapImage(start.map)!} alt="" loading="lazy" onError={(event) => (event.currentTarget.style.display = "none")} /> : null}
                <span className="pin" />
              </div>
              <div>
                {start.npc ? (
                  <div className="row" style={{ fontWeight: 600 }}>
                    <UserIcon />
                    {start.npc}
                  </div>
                ) : null}
                {start.map ? (
                  <div style={{ marginTop: 6 }}>
                    <CoordsChip coords={start.coords} zone={start.zone} />
                  </div>
                ) : null}
                {start.map?.name ? <div className="small muted" style={{ marginTop: 4 }}>{start.map.name}</div> : null}
              </div>
            </div>
          </>
        ) : null}
        <div className="eyebrow section-title">Étapes</div>
        {quest.stepIds.map((stepId, stepIndex) => (
          <StepCard key={stepId} quest={quest} stepId={stepId} position={stepIndex} index={index} data={data} />
        ))}
        <div className="eyebrow section-title">Notes</div>
        <textarea key={quest.id} defaultValue={note} placeholder="Notes sur cette quête…" onBlur={(event) => void store.saveNote("quest", String(quest.id), event.target.value)} />
      </div>
    </>
  );
}

function StepCard({ quest, stepId, position, index, data }: { quest: CatalogQuest; stepId: number; position: number; index: CatalogIndex; data: ProfileData }) {
  const store = getStore();
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const step = index.steps.get(stepId);
  if (!step) return null;
  const done = isStepDone(data, quest.id, stepId);
  const objectives = stepObjectives(index, step);
  const firstMap = objectives.map((objective) => objectiveLocation(index, objective)).find((location) => location?.map)?.map ?? null;
  return (
    <motion.div layout className={`step-card${done ? " done" : ""}`}>
      <div className="step-head">
        <button
          ref={buttonRef}
          type="button"
          className={`step-check${done ? " on" : ""}`}
          title={done ? "Décocher l'étape" : "Cocher l'étape"}
          onClick={() => {
            if (!done) emitBurst(buttonRef.current);
            void store.setStepDone(quest.id, stepId, !done);
          }}
        >
          <CheckIcon />
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700 }}>
            {position + 1}. {step.name || quest.name}
          </div>
          {step.description ? <div className="small muted" style={{ marginTop: 2, userSelect: "text" }}>{step.description}</div> : null}
          <div className="small faint">Niveau conseillé {step.optimalLevel}</div>
        </div>
        {firstMap && mapImage(firstMap) ? (
          <div className="map-thumb" style={{ width: 96, flex: "none" }}>
            <img src={mapImage(firstMap)!} alt="" loading="lazy" onError={(event) => (event.currentTarget.style.display = "none")} />
            <span className="pin" />
          </div>
        ) : null}
      </div>
      {objectives.map((objective) => {
        const location = objectiveLocation(index, objective);
        return (
          <div key={objective.id} className="objective">
            <span style={{ userSelect: "text" }}>{objective.text}</span>
            {location ? <CoordsChip coords={location.coords} zone={location.zone} compact /> : <span />}
          </div>
        );
      })}
    </motion.div>
  );
}
