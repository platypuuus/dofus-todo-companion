import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { checkForUpdate, type AvailableUpdate } from "../platform/updater.ts";

type BannerState =
  | { kind: "hidden" }
  | { kind: "available"; update: AvailableUpdate }
  | { kind: "installing"; update: AvailableUpdate; ratio: number | null }
  | { kind: "failed"; update: AvailableUpdate };

export function UpdateBanner() {
  const [state, setState] = useState<BannerState>({ kind: "hidden" });

  useEffect(() => {
    let cancelled = false;
    checkForUpdate()
      .then((update) => {
        if (!cancelled && update) setState({ kind: "available", update });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const install = (update: AvailableUpdate) => {
    setState({ kind: "installing", update, ratio: null });
    update
      .install((ratio) => setState({ kind: "installing", update, ratio }))
      .catch(() => setState({ kind: "failed", update }));
  };

  return (
    <AnimatePresence>
      {state.kind === "hidden" ? null : (
        <motion.div
          className="update-banner"
          role="status"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ type: "spring", stiffness: 400, damping: 32 }}
        >
          {state.kind === "available" ? (
            <>
              <span>Nouvelle version disponible : {state.update.version}</span>
              <button type="button" className="btn primary small" onClick={() => install(state.update)}>
                Installer
              </button>
              <button type="button" className="btn ghost small" onClick={() => setState({ kind: "hidden" })}>
                Plus tard
              </button>
            </>
          ) : state.kind === "installing" ? (
            <span>
              Installation de la version {state.update.version}
              {state.ratio === null ? "…" : ` : ${Math.round(state.ratio * 100)} %`}
            </span>
          ) : (
            <>
              <span>Échec du téléchargement de la version {state.update.version}</span>
              <button type="button" className="btn small" onClick={() => install(state.update)}>
                Réessayer
              </button>
              <button type="button" className="btn ghost small" onClick={() => setState({ kind: "hidden" })}>
                Fermer
              </button>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
