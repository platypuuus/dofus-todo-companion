import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { getStore, useAppState } from "../app/store.ts";
import { questSubAreaId } from "../catalog/catalog-index.ts";
import type { CatalogSeries, SeriesChapter } from "../catalog/types.ts";
import { isQuestEntry } from "../catalog/types.ts";
import { chapterProgress, isQuestDone, isAutomaticSeries, isQuestStarted, isTodoList, questProgress, resolveSeries, resolveSeriesQuestIds, seriesProgress, sharedSeriesIds } from "../domain/progress.ts";
import { isQuestBlocked } from "../domain/prerequisites.ts";
import { noteKey, type ProfileData } from "../domain/user-types.ts";
import type { CatalogIndex } from "../catalog/catalog-index.ts";
import { CountUp, Particles, ProgressRing } from "./effects.tsx";
import { ExternalButton, PinButton, RepeatChip, TodoListButton, Toggle } from "./common.tsx";
import { dofusIcon, seriesKindLabel, zoneName } from "./helpers.ts";
import { CheckIcon, ChevronIcon, ExternalIcon, ShareIcon } from "./icons.tsx";
import { openExternal } from "../platform/platform.ts";

export function SeriesView() {
  const store = getStore();
  const index = useAppState((state) => state.index)!;
  const data = useAppState((state) => state.data);
  const seriesId = useAppState((state) => state.selectedSeriesId);
  const animations = useAppState((state) => state.settings.animationsEnabled);
  const series = seriesId ? resolveSeries(index, data, seriesId) : null;
  if (!series || !seriesId) {
    return (
      <section className="panel">
        <div className="empty" style={{ margin: "auto" }}>
          <div className="eyebrow">Parcours</div>
          <p>Sélectionne une série suivie, ou ajoute-en depuis le catalogue.</p>
          <button type="button" className="btn primary" onClick={() => store.setScreen("catalog")}>
            Ouvrir le catalogue
          </button>
        </div>
      </section>
    );
  }
  const followed = data.followed.find((entry) => entry.seriesId === seriesId);
  const progress = seriesProgress(data, resolveSeriesQuestIds(index, data, seriesId));
  const icon = dofusIcon(index, series);
  return (
    <section className="panel">
      <div className="panel-body" style={{ padding: 0 }}>
        <AnimatePresence mode="wait">
          <motion.div key={seriesId} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
            <div className="hero">
              <div className="pedestal">
                <motion.div className="halo" animate={animations ? { scale: [1, 1.12, 1], opacity: [0.75, 1, 0.75] } : { scale: 1 }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} />
                <Particles enabled={animations} />
                <div className="mist" />
                <div className="stone" />
                <motion.div className="relic" animate={animations ? { y: [0, -8, 0], rotate: [0, 1.5, 0] } : { y: 0 }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}>
                  {icon ? <img src={icon} alt="" /> : <NeutralRelic />}
                </motion.div>
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="eyebrow">{seriesKindLabel(series)}{series.parentLabel && series.kind === "achievement" ? ` · ${series.parentLabel}` : ""}</div>
                <h1>{series.name}</h1>
                <div className="muted">
                  {progress.done} / {progress.total} quêtes terminées · {series.chapters.length} chapitre{series.chapters.length > 1 ? "s" : ""}
                </div>
                <div className="hero-actions">
                  {series.sourceUrl ? <ExternalButton url={series.sourceUrl} label={series.kind === "duffus_guide" ? "Voir sur Duffus" : "Voir la source"} /> : null}
                  {followed ? (
                    <label className="row small muted">
                      Priorité
                      <select value={followed.priority} onChange={(event) => void store.setSeriesPriority(seriesId, Number(event.target.value))}>
                        <option value={0}>normale</option>
                        <option value={1}>★</option>
                        <option value={2}>★★</option>
                        <option value={3}>★★★</option>
                      </select>
                    </label>
                  ) : null}
                  {isAutomaticSeries(seriesId) ? (
                    <button type="button" className="btn ghost" onClick={() => void store.deleteCustomSeries(seriesId)}>
                      {isTodoList(seriesId) ? "Vider la liste" : "Tout désépingler"}
                    </button>
                  ) : (
                    <button type="button" className="btn ghost" onClick={() => void store.unfollowSeries(seriesId)}>
                      Ne plus suivre
                    </button>
                  )}
                </div>
              </div>
              <div className="big-ring">
                <ProgressRing ratio={progress.ratio} size={120} stroke={9}>
                  <div className="value">
                    <div>
                      <strong>
                        <CountUp value={Math.round(progress.ratio * 100)} />%
                      </strong>
                      <span className="small muted">progression</span>
                    </div>
                  </div>
                </ProgressRing>
              </div>
            </div>
            <Journey series={series} index={index} data={data} />
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

function NeutralRelic() {
  return (
    <svg width="78" height="92" viewBox="0 0 78 92" aria-hidden="true">
      <defs>
        <radialGradient id="relic-g" cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#e7f7c9" />
          <stop offset="0.45" stopColor="#a6e05a" />
          <stop offset="1" stopColor="#3f6b22" />
        </radialGradient>
      </defs>
      <circle cx="39" cy="50" r="30" fill="url(#relic-g)" opacity="0.9" />
      <circle cx="39" cy="50" r="36" fill="none" stroke="#a6e05a" strokeOpacity="0.35" strokeDasharray="4 6" />
      <circle cx="30" cy="40" r="8" fill="white" opacity="0.3" />
    </svg>
  );
}

function Journey({ series, index, data }: { series: CatalogSeries; index: CatalogIndex; data: ProfileData }) {
  const [collapseDone, setCollapseDone] = useState(true);
  const store = getStore();
  const note = data.notes.get(noteKey("series", series.id))?.text ?? "";
  const currentChapter = series.chapters.findIndex((chapter) => chapterProgress(data, chapter).ratio < 1 && chapter.entries.some(isQuestEntry));
  return (
    <div className="journey">
      <div className="journey-toolbar">
        <span className="eyebrow">Parcours chapitre par chapitre</span>
        <Toggle on={collapseDone} onChange={setCollapseDone} label="Réduire les chapitres terminés" />
      </div>
      {series.chapters.map((chapter, chapterIndex) => (
        <Chapter
          key={`${chapterIndex}-${chapter.title}`}
          chapter={chapter}
          position={chapterIndex}
          current={chapterIndex === currentChapter}
          collapseDone={collapseDone}
          index={index}
          data={data}
          series={series}
        />
      ))}
      <div className="section-title eyebrow">Notes sur la série</div>
      <textarea defaultValue={note} key={series.id} placeholder="Notes libres…" onBlur={(event) => void store.saveNote("series", series.id, event.target.value)} />
    </div>
  );
}

function Chapter({
  chapter,
  position,
  current,
  collapseDone,
  index,
  data,
  series,
}: {
  chapter: SeriesChapter;
  position: number;
  current: boolean;
  collapseDone: boolean;
  index: CatalogIndex;
  data: ProfileData;
  series: CatalogSeries;
}) {
  const progress = chapterProgress(data, chapter);
  const done = progress.total > 0 && progress.ratio >= 1;
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);
  const open = manualOpen ?? !(collapseDone && done);
  const largeChapter = chapter.entries.length > 60;
  const [showAll, setShowAll] = useState(false);
  const entries = largeChapter && !showAll ? chapter.entries.slice(0, 60) : chapter.entries;
  return (
    <motion.div className="chapter" layout="position" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(position * 0.04, 0.4) }}>
      <div className={`chapter-node${done ? " done" : current ? " current" : ""}`}>{done ? <CheckIcon /> : position + 1}</div>
      <div className="chapter-card">
        <button type="button" className="chapter-header" onClick={() => setManualOpen(!open)} aria-expanded={open}>
          <ChevronIcon open={open} />
          <div className="title">
            {chapter.group ? <div className="eyebrow" style={{ fontSize: 10 }}>{chapter.group}</div> : null}
            {chapter.title}
          </div>
          <span className={`chip${done ? " accent" : ""}`}>
            {progress.done} / {progress.total}
          </span>
        </button>
        <div className="chapter-bar">
          <motion.div initial={false} animate={{ width: `${progress.ratio * 100}%` }} transition={{ type: "spring", stiffness: 80, damping: 18 }} />
        </div>
        <AnimatePresence initial={false}>
          {open ? (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} style={{ overflow: "hidden" }}>
              {entries.map((entry, entryIndex) =>
                isQuestEntry(entry) ? (
                  <QuestRow key={`${entry.questId}-${entryIndex}`} questId={entry.questId} index={index} data={data} series={series} />
                ) : (
                  <div key={`label-${entryIndex}`} className="label-row">
                    <span>{entry.label}</span>
                    <span className="row">
                      <span className="chip">non rapprochée</span>
                      {entry.url ? (
                        <button type="button" className="icon-button" title="Ouvrir la source" onClick={() => void openExternal(entry.url!)}>
                          <ExternalIcon />
                        </button>
                      ) : null}
                    </span>
                  </div>
                ),
              )}
              {largeChapter && !showAll ? (
                <div className="label-row" style={{ fontStyle: "normal" }}>
                  <button type="button" className="btn small" onClick={() => setShowAll(true)}>
                    Afficher les {chapter.entries.length - 60} autres quêtes
                  </button>
                </div>
              ) : null}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function QuestRow({ questId, index, data, series }: { questId: number; index: CatalogIndex; data: ProfileData; series: CatalogSeries }) {
  const store = getStore();
  const quest = index.quests.get(questId);
  const level = useAppState((state) => state.profile?.characterLevel ?? null);
  const shared = useMemo(() => sharedSeriesIds(index, data, questId).filter((id) => id !== series.id), [index, data, questId, series.id]);
  if (!quest) return null;
  const done = isQuestDone(data, questId);
  const started = isQuestStarted(data, quest);
  const progress = questProgress(data, quest);
  const blocked = !done && !started && isQuestBlocked(index, data, quest, level);
  const zone = zoneName(index, questSubAreaId(index, quest));
  return (
    <div className="quest-line">
      <button type="button" className={`quest-row${done ? " done" : ""}`} onClick={() => store.openQuest(questId)}>
        <span
          className={`status-icon${done ? " done" : started ? " progress" : blocked ? " blocked" : ""}`}
          style={started && !done ? ({ "--p": `${Math.round(progress.ratio * 100)}%` } as React.CSSProperties) : undefined}
        >
          {done ? <CheckIcon /> : null}
        </span>
        <span style={{ minWidth: 0 }}>
          <div className="q-name">{quest.name}</div>
          <div className="meta small muted">
            <span>Niv. {quest.levelMin}</span>
            <RepeatChip quest={quest} />
            {zone ? <span>· {zone}</span> : null}
            {started && !done ? <span>· étape {progress.done + 1}/{progress.total}</span> : null}
            {blocked ? <span style={{ color: "var(--danger)" }}>· prérequis</span> : null}
          </div>
        </span>
        {shared.length > 0 ? (
          <span className="chip gold" title={`Aussi dans : ${shared.map((id) => store.seriesName(id)).join(", ")}`}>
            <ShareIcon />×{shared.length + 1}
          </span>
        ) : (
          <span />
        )}
      </button>
      <PinButton quest={quest} compact />
      <TodoListButton quest={quest} compact />
    </div>
  );
}
