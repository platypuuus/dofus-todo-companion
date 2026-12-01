import { AnimatePresence, motion } from "motion/react";
import { useMemo } from "react";
import { getStore, useAppState } from "../app/store.ts";
import { resolveSeries, resolveSeriesQuestIds, seriesProgress } from "../domain/progress.ts";
import { ProgressRing } from "./effects.tsx";
import { dofusIcon, seriesKindLabel } from "./helpers.ts";
import { PlusIcon } from "./icons.tsx";

export function SeriesSidebar() {
  const store = getStore();
  const index = useAppState((state) => state.index)!;
  const data = useAppState((state) => state.data);
  const selected = useAppState((state) => state.selectedSeriesId);
  const rows = useMemo(
    () =>
      data.followed
        .map((followed) => {
          const series = resolveSeries(index, data, followed.seriesId);
          if (!series) return null;
          const progress = seriesProgress(data, resolveSeriesQuestIds(index, data, followed.seriesId));
          return { followed, series, progress, icon: dofusIcon(index, series) };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null)
        .sort((a, b) => b.followed.priority - a.followed.priority),
    [index, data],
  );
  return (
    <aside className="panel series-panel">
      <div className="panel-head">
        <span className="eyebrow">Séries suivies</span>
        <button type="button" className="btn small" onClick={() => store.setScreen("catalog")}>
          <PlusIcon />
          Ajouter
        </button>
      </div>
      <div className="panel-body">
        {rows.length === 0 ? (
          <div className="empty">
            Aucune série suivie pour ce profil.
            <br />
            <button type="button" className="btn primary" onClick={() => store.setScreen("catalog")}>
              Choisir des séries
            </button>
          </div>
        ) : null}
        <AnimatePresence initial={false}>
          {rows.map((row) => (
            <motion.button
              layout
              key={row.series.id}
              type="button"
              className="series-item"
              onClick={() => store.selectSeries(row.series.id)}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
            >
              {selected === row.series.id ? <motion.span layoutId="series-selected" className="selected-bg" transition={{ type: "spring", stiffness: 420, damping: 36 }} /> : null}
              <div className="series-thumb">
                <ProgressRing ratio={row.progress.ratio}>
                  {row.icon ? (
                    <div className="ring-label">
                      <img src={row.icon} alt="" />
                    </div>
                  ) : (
                    <div className="ring-label">{Math.round(row.progress.ratio * 100)}%</div>
                  )}
                </ProgressRing>
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="name">{row.series.name}</div>
                <div className="small muted">
                  {row.progress.done}/{row.progress.total} quêtes · {seriesKindLabel(row.series)}
                </div>
                {row.followed.priority > 0 ? <div className="small" style={{ color: "var(--gold)" }}>{"★".repeat(row.followed.priority)}</div> : null}
              </div>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
    </aside>
  );
}
