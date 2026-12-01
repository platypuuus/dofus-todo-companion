import { motion } from "motion/react";
import { useMemo } from "react";
import { useAppState } from "../app/store.ts";
import { questStartMap } from "../catalog/catalog-index.ts";
import { catalogAsset } from "../catalog/catalog-index.ts";
import { resolveSeriesQuestIds, isQuestDone } from "../domain/progress.ts";

export function Backdrop() {
  const index = useAppState((state) => state.index);
  const data = useAppState((state) => state.data);
  const seriesId = useAppState((state) => state.selectedSeriesId);
  const openQuestId = useAppState((state) => state.openQuestId);
  const animations = useAppState((state) => state.settings.animationsEnabled);
  const image = useMemo(() => {
    if (!index) return null;
    const candidates: number[] = [];
    if (openQuestId !== null) candidates.push(openQuestId);
    if (seriesId) {
      const ids = resolveSeriesQuestIds(index, data, seriesId);
      const next = ids.find((id) => !isQuestDone(data, id));
      if (next !== undefined) candidates.push(next);
      candidates.push(...ids);
    }
    for (const id of candidates) {
      const quest = index.quests.get(id);
      const map = quest ? questStartMap(index, quest) : null;
      if (map?.image) return catalogAsset(map.image);
    }
    return null;
  }, [index, data, seriesId, openQuestId]);
  return (
    <>
      <div className="backdrop-fallback" />
      {image ? (
        <motion.div
          key={image}
          className="backdrop"
          style={{ backgroundImage: `url(${image})` }}
          initial={{ opacity: 0 }}
          animate={animations ? { opacity: 1, scale: [1.05, 1.15, 1.05], x: [0, -30, 0], y: [0, 16, 0] } : { opacity: 1, scale: 1.05 }}
          transition={{ opacity: { duration: 1.2 }, default: { duration: 40, repeat: Infinity, ease: "easeInOut" } }}
        />
      ) : null}
      <div className="vignette" />
    </>
  );
}
