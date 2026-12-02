import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect } from "react";
import { registerShortcuts } from "../platform/platform.ts";
import { Backdrop } from "../ui/Backdrop.tsx";
import { CatalogScreen } from "../ui/CatalogScreen.tsx";
import { Toasts } from "../ui/common.tsx";
import { BurstLayer } from "../ui/effects.tsx";
import { MiniView } from "../ui/MiniView.tsx";
import { QuestSheet } from "../ui/QuestSheet.tsx";
import { SeriesSidebar } from "../ui/SeriesSidebar.tsx";
import { SeriesView } from "../ui/SeriesView.tsx";
import { SettingsScreen } from "../ui/SettingsScreen.tsx";
import { TitleBar } from "../ui/TitleBar.tsx";
import { TodoPanel } from "../ui/TodoPanel.tsx";
import { UpdateBanner } from "../ui/UpdateBanner.tsx";
import { getStore, useAppState } from "./store.ts";
import { toggleMini, toggleOnTop } from "./window-mode.ts";

const COLLECTOR_INTERVAL_MS = 30_000;

export function App() {
  const status = useAppState((state) => state.status);
  const error = useAppState((state) => state.error);
  const mode = useAppState((state) => state.mode);
  const screen = useAppState((state) => state.screen);
  const animations = useAppState((state) => state.settings.animationsEnabled);

  useEffect(() => {
    if (status !== "ready") return;
    const store = getStore();
    void store.syncCollector();
    const timer = setInterval(() => {
      void store.resetExpiredQuests();
      void store.syncCollector();
    }, COLLECTOR_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [status]);

  useEffect(() => {
    if (status !== "ready") return;
    let dispose: (() => void) | null = null;
    let cancelled = false;
    registerShortcuts({ toggleMini: () => void toggleMini(), toggleOnTop: () => void toggleOnTop() })
      .then((cleanup) => {
        if (cancelled) cleanup();
        else dispose = cleanup;
      })
      .catch((reason) => getStore().toast(`Raccourcis indisponibles : ${String(reason)}`, "error"));
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [status]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") getStore().openQuest(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (status === "loading") {
    return (
      <div className="loading">
        <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.6, repeat: Infinity }}>
          <div className="eyebrow">Chargement du catalogue…</div>
        </motion.div>
      </div>
    );
  }
  if (status === "error") {
    return (
      <div className="loading">
        <div>
          <div className="eyebrow" style={{ color: "var(--danger)" }}>Erreur</div>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion={animations ? "user" : "always"}>
      <div className="app">
        <Backdrop />
        {mode === "mini" ? (
          <MiniView />
        ) : (
          <>
            <TitleBar />
            <AnimatePresence mode="wait">
              <motion.main
                key={screen}
                className={`main${screen === "home" ? "" : " single"}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {screen === "home" ? (
                  <>
                    <SeriesSidebar />
                    <SeriesView />
                    <TodoPanel />
                  </>
                ) : screen === "catalog" ? (
                  <CatalogScreen />
                ) : (
                  <SettingsScreen />
                )}
              </motion.main>
            </AnimatePresence>
            <QuestSheet />
            <UpdateBanner />
          </>
        )}
        <BurstLayer enabled={animations} />
        <Toasts />
      </div>
    </MotionConfig>
  );
}
