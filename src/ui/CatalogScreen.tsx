import { AnimatePresence, motion } from "motion/react";
import { useDeferredValue, useMemo, useState } from "react";
import { getStore, useAppState } from "../app/store.ts";
import type { CatalogQuest, CatalogSeries, RepeatKind } from "../catalog/types.ts";
import { customSeriesAsCatalog, isAutomaticSeries, isQuestDone, pinnedQuestIds, seriesProgress, todoListQuestIds } from "../domain/progress.ts";
import { normalizeText } from "./text.ts";
import { PinButton, RepeatChip, TodoListButton } from "./common.tsx";
import { ProgressRing } from "./effects.tsx";
import { dofusIcon, repeatLabel } from "./helpers.ts";
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, CloseIcon, PlusIcon } from "./icons.tsx";

type Tab = "duffus" | "nowel" | "category" | "achievement" | "pinned" | "todo" | "custom";

const TABS: { id: Tab; label: string }[] = [
  { id: "duffus", label: "Guides Duffus" },
  { id: "nowel", label: "Île de Nowel" },
  { id: "category", label: "Catégories DofusDB" },
  { id: "achievement", label: "Succès" },
  { id: "pinned", label: "Quêtes épinglées" },
  { id: "todo", label: "TODO liste" },
  { id: "custom", label: "Séries personnelles" },
];

const KIND_BY_TAB: Record<Exclude<Tab, "custom" | "pinned" | "todo">, CatalogSeries["kind"]> = {
  duffus: "duffus_guide",
  nowel: "nowel_page",
  category: "dofusdb_category",
  achievement: "achievement",
};

export function CatalogScreen() {
  const [tab, setTab] = useState<Tab>("duffus");
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const index = useAppState((state) => state.index)!;
  const data = useAppState((state) => state.data);
  const list = useMemo(() => {
    if (tab === "custom") return data.customSeries.filter((series) => !isAutomaticSeries(series.id)).map(customSeriesAsCatalog);
    if (tab === "pinned" || tab === "todo") return [];
    const kind = KIND_BY_TAB[tab];
    const needle = normalizeText(deferred);
    return index.catalog.series.filter((series) => series.kind === kind && (!needle || normalizeText(`${series.name} ${series.parentLabel ?? ""}`).includes(needle)));
  }, [tab, deferred, index, data.customSeries]);
  const groups = useMemo(() => {
    if (tab !== "achievement") return [{ label: null as string | null, items: list }];
    const map = new Map<string, CatalogSeries[]>();
    for (const series of list) {
      const key = series.parentLabel ?? "Succès";
      map.set(key, [...(map.get(key) ?? []), series]);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([label, items]) => ({ label, items }));
  }, [list, tab]);
  return (
    <section className="panel">
      <div className="panel-head" style={{ flexWrap: "wrap" }}>
        <div className="catalog-tabs">
          {TABS.map((entry) => (
            <button key={entry.id} type="button" className={`nav-tab${tab === entry.id ? " active" : ""}`} onClick={() => setTab(entry.id)}>
              {entry.label}
              {tab === entry.id ? <motion.span layoutId="catalog-underline" className="nav-underline" /> : null}
            </button>
          ))}
        </div>
        {tab !== "custom" ? <input className="search" placeholder={tab === "pinned" ? "Rechercher une quête répétable…" : tab === "todo" ? "Rechercher une quête…" : "Rechercher une série…"} value={query} onChange={(event) => setQuery(event.target.value)} /> : null}
      </div>
      <div className="panel-body" style={{ padding: "4px 16px 20px" }}>
        {tab === "custom" ? <CustomSeriesManager /> : null}
        {tab === "pinned" ? <PinnedQuests query={deferred} /> : null}
        {tab === "todo" ? <TodoListQuests query={deferred} /> : null}
        {tab === "nowel" && index.catalog.meta.sources.some((source) => source.name === "dofuspourlesnoobs.com") ? (
          <p className="small muted">Liste lue sur dofuspourlesnoobs.com. La page lue décrivait l'édition close le 06 janvier 2026 ; relancer l'import pour l'édition suivante.</p>
        ) : null}
        {tab === "achievement" ? <p className="small muted">Succès DofusDB dont un objectif exige une quête terminée (critère Qf).</p> : null}
        {groups.map((group) => (
          <div key={group.label ?? "all"}>
            {group.label ? <div className="eyebrow group-title">{group.label}</div> : null}
            <div className="catalog-grid">
              {group.items.map((series) => (
                <SeriesCard key={series.id} series={series} />
              ))}
            </div>
          </div>
        ))}
        {list.length === 0 && tab !== "custom" && tab !== "pinned" && tab !== "todo" ? <div className="empty">Aucune série ne correspond.</div> : null}
      </div>
    </section>
  );
}

const REPEAT_KINDS: RepeatKind[] = ["daily", "weekly", "almanax", "special"];

const PAGE_SIZE = 60;

function QuestResultRow({ quest }: { quest: CatalogQuest }) {
  const store = getStore();
  const index = useAppState((state) => state.index)!;
  const done = useAppState((state) => isQuestDone(state.data, quest.id));
  return (
    <div className="result-row">
      <button type="button" className="grow" style={{ textAlign: "left" }} onClick={() => store.openQuest(quest.id)}>
        {quest.name} <span className="small faint">niv. {quest.levelMin} · {index.categories.get(quest.categoryId) ?? ""}</span>
      </button>
      {done ? <span className="chip accent">faite</span> : null}
      <RepeatChip quest={quest} />
      <PinButton quest={quest} compact />
      <TodoListButton quest={quest} compact />
    </div>
  );
}

function TodoListQuests({ query }: { query: string }) {
  const index = useAppState((state) => state.index)!;
  const data = useAppState((state) => state.data);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const included = todoListQuestIds(data).flatMap((id) => index.quests.get(id) ?? []);
  const needle = normalizeText(query);
  const quests = index.catalog.quests.filter((quest) => !needle || normalizeText(quest.name).includes(needle));
  return (
    <div>
      <div className="eyebrow group-title">TODO liste ({included.length})</div>
      {included.length === 0 ? <p className="small muted">La liste est vide. Ajoute une quête ci-dessous.</p> : null}
      {included.map((quest) => (
        <QuestResultRow key={quest.id} quest={quest} />
      ))}
      <div className="eyebrow group-title">Toutes les quêtes ({quests.length})</div>
      {quests.slice(0, limit).map((quest) => (
        <QuestResultRow key={quest.id} quest={quest} />
      ))}
      {quests.length === 0 ? <div className="empty">Aucune quête ne correspond.</div> : null}
      {quests.length > limit ? (
        <button type="button" className="btn small" style={{ marginTop: 8 }} onClick={() => setLimit(limit + PAGE_SIZE)}>
          Afficher plus ({quests.length - limit} restantes)
        </button>
      ) : null}
    </div>
  );
}

function PinnedQuests({ query }: { query: string }) {
  const index = useAppState((state) => state.index)!;
  const data = useAppState((state) => state.data);
  const [kind, setKind] = useState<RepeatKind | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const pinned = pinnedQuestIds(data).flatMap((id) => index.quests.get(id) ?? []);
  const needle = normalizeText(query);
  const quests = index.catalog.quests.filter(
    (quest) => quest.repeat !== null && (kind === null || quest.repeat === kind) && (!needle || normalizeText(quest.name).includes(needle)),
  );
  const select = (next: RepeatKind | null) => {
    setKind(next);
    setLimit(PAGE_SIZE);
  };
  return (
    <div>
      <div className="eyebrow group-title">Quêtes épinglées ({pinned.length})</div>
      {pinned.length === 0 ? <p className="small muted">Aucune quête épinglée. Épingle une quête ci-dessous pour l'ajouter à la série « Quêtes répétables ».</p> : null}
      {pinned.map((quest) => (
        <QuestResultRow key={quest.id} quest={quest} />
      ))}
      <div className="eyebrow group-title">Toutes les quêtes répétables ({quests.length})</div>
      <div className="row" style={{ marginBottom: 8 }}>
        <button type="button" className={`chip${kind === null ? " accent" : ""}`} onClick={() => select(null)}>
          toutes
        </button>
        {REPEAT_KINDS.map((entry) => (
          <button key={entry} type="button" className={`chip${kind === entry ? " accent" : ""}`} onClick={() => select(entry)}>
            {repeatLabel(entry)}
          </button>
        ))}
      </div>
      {quests.slice(0, limit).map((quest) => (
        <QuestResultRow key={quest.id} quest={quest} />
      ))}
      {quests.length === 0 ? <div className="empty">Aucune quête ne correspond.</div> : null}
      {quests.length > limit ? (
        <button type="button" className="btn small" style={{ marginTop: 8 }} onClick={() => setLimit(limit + PAGE_SIZE)}>
          Afficher plus ({quests.length - limit} restantes)
        </button>
      ) : null}
    </div>
  );
}

function SeriesCard({ series }: { series: CatalogSeries }) {
  const store = getStore();
  const index = useAppState((state) => state.index)!;
  const data = useAppState((state) => state.data);
  const followed = data.followed.some((entry) => entry.seriesId === series.id);
  const questIds = index.seriesQuestIds.get(series.id) ?? series.chapters.flatMap((chapter) => chapter.entries.flatMap((entry) => ("questId" in entry ? [entry.questId] : [])));
  const progress = seriesProgress(data, questIds);
  const icon = dofusIcon(index, series);
  return (
    <motion.div layout className={`catalog-card${followed ? " followed" : ""}`} whileHover={{ y: -2 }}>
      <ProgressRing ratio={progress.ratio} size={42} stroke={4}>
        <div className="ring-label">{icon && !icon.startsWith("http") ? <img src={icon} alt="" style={{ width: 22, height: 22 }} /> : `${Math.round(progress.ratio * 100)}%`}</div>
      </ProgressRing>
      <div className="info">
        <strong title={series.name}>{series.name}</strong>
        <span className="small muted">
          {questIds.length} quêtes · {series.chapters.length} chap.
        </span>
      </div>
      {followed ? (
        <button type="button" className="btn small" onClick={() => void store.unfollowSeries(series.id)} title="Ne plus suivre">
          <CheckIcon />
          Suivie
        </button>
      ) : (
        <button type="button" className="btn small primary" onClick={() => void store.followSeries(series.id).then(() => store.toast(`Série suivie : ${series.name}`, "success"))}>
          <PlusIcon />
          Suivre
        </button>
      )}
    </motion.div>
  );
}

function CustomSeriesManager() {
  const store = getStore();
  const data = useAppState((state) => state.data);
  const [editing, setEditing] = useState<{ id?: string; name: string; questIds: number[] } | null>(null);
  if (editing) return <CustomSeriesEditor initial={editing} onClose={() => setEditing(null)} />;
  return (
    <div style={{ marginBottom: 14 }}>
      <p className="small muted">Compose une série à partir de n'importe quelles quêtes du catalogue.</p>
      <div className="row">
        <button type="button" className="btn primary" onClick={() => setEditing({ name: "", questIds: [] })}>
          <PlusIcon />
          Nouvelle série
        </button>
      </div>
      {data.customSeries.filter((series) => !isAutomaticSeries(series.id)).map((series) => (
        <div key={series.id} className="result-row" style={{ marginTop: 6 }}>
          <span className="grow">
            <strong>{series.name}</strong> <span className="muted small">· {series.questIds.length} quêtes</span>
          </span>
          <button type="button" className="btn small" onClick={() => setEditing({ id: series.id, name: series.name, questIds: series.questIds })}>
            Modifier
          </button>
          <button type="button" className="btn small danger" onClick={() => void store.deleteCustomSeries(series.id)}>
            Supprimer
          </button>
        </div>
      ))}
    </div>
  );
}

function CustomSeriesEditor({ initial, onClose }: { initial: { id?: string; name: string; questIds: number[] }; onClose: () => void }) {
  const store = getStore();
  const index = useAppState((state) => state.index)!;
  const data = useAppState((state) => state.data);
  const [name, setName] = useState(initial.name);
  const [questIds, setQuestIds] = useState<number[]>(initial.questIds);
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const results = useMemo(() => {
    const needle = normalizeText(deferred);
    if (needle.length < 2) return [];
    return index.catalog.quests.filter((quest) => normalizeText(quest.name).includes(needle)).slice(0, 40);
  }, [deferred, index]);
  const move = (position: number, delta: number) => {
    const next = [...questIds];
    const target = position + delta;
    if (target < 0 || target >= next.length) return;
    [next[position], next[target]] = [next[target], next[position]];
    setQuestIds(next);
  };
  return (
    <div className="settings-card" style={{ marginBottom: 16 }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h3>{initial.id ? "Modifier la série" : "Nouvelle série personnelle"}</h3>
        <button type="button" className="icon-button" onClick={onClose} title="Fermer">
          <CloseIcon />
        </button>
      </div>
      <div className="field">
        <label htmlFor="custom-name">Nom</label>
        <input id="custom-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Nom de la série" />
      </div>
      <div className="custom-editor">
        <div>
          <div className="eyebrow" style={{ marginBottom: 6 }}>Rechercher des quêtes</div>
          <input style={{ width: "100%" }} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nom de quête (2 lettres min.)" />
          <div style={{ marginTop: 8, maxHeight: 320, overflowY: "auto" }}>
            {results.map((quest) => (
              <div key={quest.id} className="result-row">
                <span className="grow">
                  {quest.name} <span className="small faint">niv. {quest.levelMin}</span>
                </span>
                {isQuestDone(data, quest.id) ? <span className="chip accent">faite</span> : null}
                <button type="button" className="btn small" disabled={questIds.includes(quest.id)} onClick={() => setQuestIds([...questIds, quest.id])}>
                  <PlusIcon />
                </button>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="eyebrow" style={{ marginBottom: 6 }}>
            Quêtes de la série ({questIds.length})
          </div>
          <div style={{ maxHeight: 360, overflowY: "auto" }}>
            <AnimatePresence initial={false}>
              {questIds.map((id, position) => (
                <motion.div key={id} layout className="result-row" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
                  <span className="faint small" style={{ width: 22 }}>{position + 1}</span>
                  <span className="grow">{index.quests.get(id)?.name ?? `#${id}`}</span>
                  <button type="button" className="icon-button" onClick={() => move(position, -1)} title="Monter">
                    <ArrowUpIcon />
                  </button>
                  <button type="button" className="icon-button" onClick={() => move(position, 1)} title="Descendre">
                    <ArrowDownIcon />
                  </button>
                  <button type="button" className="icon-button" onClick={() => setQuestIds(questIds.filter((entry) => entry !== id))} title="Retirer">
                    <CloseIcon />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button
          type="button"
          className="btn primary"
          disabled={questIds.length === 0}
          onClick={async () => {
            const id = await store.saveCustomSeries({ id: initial.id, name, questIds });
            store.toast("Série enregistrée", "success");
            onClose();
            if (id) store.selectSeries(id);
          }}
        >
          Enregistrer
        </button>
        <button type="button" className="btn ghost" onClick={onClose}>
          Annuler
        </button>
      </div>
    </div>
  );
}
