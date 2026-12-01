import { motion } from "motion/react";
import { getStore, useAppState, type CollectorState, type Screen } from "../app/store.ts";
import { closeWindow, minimizeWindow, startDragging } from "../platform/platform.ts";
import { toggleMini, toggleOnTop } from "../app/window-mode.ts";
import { formatTime } from "./helpers.ts";
import { BrandMark, CloseIcon, MiniIcon, MinusIcon, PinIcon, RefreshIcon, SparkIcon, SparkOffIcon } from "./icons.tsx";

export function collectorLabel(collector: CollectorState): { tone: "ok" | "warn" | "off" | ""; text: string } {
  switch (collector.kind) {
    case "idle":
      return { tone: "", text: "Collecteur : en attente" };
    case "offline":
      return { tone: "off", text: "Collecteur hors ligne, cochage manuel" };
    case "ok":
      return { tone: "ok", text: `${collector.snapshot.character ?? "Personnage"} synchronisé à ${formatTime(collector.at)}` };
    case "mismatch":
      return { tone: "warn", text: `Personnage actif : ${collector.snapshot.character ?? "?"} (autre profil)` };
    case "no_character":
      return { tone: "warn", text: `Associer ${collector.snapshot.character ?? "le personnage"} à ce profil ?` };
  }
}

export function onDragStart(event: React.MouseEvent) {
  if (event.button !== 0) return;
  if ((event.target as HTMLElement).closest("button, select, input, a")) return;
  void startDragging();
}

const TABS: { id: Screen; label: string }[] = [
  { id: "home", label: "Suivi" },
  { id: "catalog", label: "Catalogue" },
  { id: "settings", label: "Réglages" },
];

export function TitleBar() {
  const store = getStore();
  const profiles = useAppState((state) => state.profiles);
  const profile = useAppState((state) => state.profile);
  const collector = useAppState((state) => state.collector);
  const settings = useAppState((state) => state.settings);
  const screen = useAppState((state) => state.screen);
  const label = collectorLabel(collector);
  return (
    <header className="titlebar" onMouseDown={onDragStart}>
      <div className="drag">
        <div className="brand">
          <BrandMark />
          Quest Companion
        </div>
        <nav className="nav-tabs" aria-label="Navigation">
          {TABS.map((tab) => (
            <button key={tab.id} type="button" className={`nav-tab${screen === tab.id ? " active" : ""}`} onClick={() => store.setScreen(tab.id)}>
              {tab.label}
              {screen === tab.id ? <motion.span layoutId="nav-underline" className="nav-underline" /> : null}
            </button>
          ))}
        </nav>
        <span style={{ flex: 1 }} />
        <button
          type="button"
          className="collector-badge"
          onClick={() => {
            if (collector.kind === "no_character" || collector.kind === "mismatch") store.setScreen("settings");
            else void store.syncCollector();
          }}
          title="Synchroniser avec l'API locale"
        >
          <span className={`dot ${label.tone}`} />
          {label.text}
          <RefreshIcon />
        </button>
        <select className="profile-select" value={profile?.id ?? ""} onChange={(event) => void store.selectProfile(event.target.value)} aria-label="Profil">
          {profiles.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.name}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        className={`icon-button${settings.animationsEnabled ? " active" : ""}`}
        onClick={() => void store.saveSetting("animationsEnabled", !settings.animationsEnabled)}
        title={settings.animationsEnabled ? "Couper les animations" : "Activer les animations"}
      >
        {settings.animationsEnabled ? <SparkIcon /> : <SparkOffIcon />}
      </button>
      <button type="button" className={`icon-button${settings.alwaysOnTop ? " active" : ""}`} onClick={() => void toggleOnTop()} title="Toujours au premier plan (Ctrl+Alt+F)">
        <PinIcon />
      </button>
      <button type="button" className="icon-button" onClick={() => void toggleMini()} title="Mode mini (Ctrl+Alt+D)">
        <MiniIcon />
      </button>
      <button type="button" className="icon-button" onClick={() => void minimizeWindow()} title="Réduire">
        <MinusIcon />
      </button>
      <button type="button" className="icon-button close" onClick={() => void closeWindow()} title="Fermer">
        <CloseIcon />
      </button>
    </header>
  );
}
