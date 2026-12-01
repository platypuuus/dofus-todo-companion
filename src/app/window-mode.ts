import { applyBounds, MINI_SIZE, readBounds, setAlwaysOnTop } from "../platform/platform.ts";
import { getStore } from "./store.ts";

const FULL_MIN = { width: 760, height: 520 };
const DEFAULT_FULL = { width: 1280, height: 820 };

let switching = false;

export async function setWindowMode(mode: "full" | "mini") {
  const store = getStore();
  const state = store.getState();
  if (state.mode === mode || switching) return;
  switching = true;
  try {
    const current = await readBounds();
    if (mode === "mini") {
      if (current) await store.saveSetting("fullBounds", current);
      const saved = state.settings.miniBounds;
      const target = saved ?? (current ? { x: current.x + current.width - MINI_SIZE.width - 24, y: current.y + 24, ...MINI_SIZE } : null);
      store.setMode("mini");
      if (target) await applyBounds({ ...target, width: MINI_SIZE.width, height: MINI_SIZE.height }, { width: 280, height: 200 });
      await setAlwaysOnTop(true);
    } else {
      if (current) await store.saveSetting("miniBounds", current);
      const saved = state.settings.fullBounds;
      const target = saved ?? (current ? { x: Math.max(0, current.x - DEFAULT_FULL.width + MINI_SIZE.width), y: current.y, ...DEFAULT_FULL } : null);
      store.setMode("full");
      if (target) await applyBounds(target, FULL_MIN);
      await setAlwaysOnTop(state.settings.alwaysOnTop);
    }
  } finally {
    switching = false;
  }
}

export async function toggleMini() {
  await setWindowMode(getStore().getState().mode === "mini" ? "full" : "mini");
}

export async function toggleOnTop() {
  const store = getStore();
  const next = !store.getState().settings.alwaysOnTop;
  await store.saveSetting("alwaysOnTop", next);
  if (store.getState().mode === "full") await setAlwaysOnTop(next);
  store.toast(next ? "Fenêtre épinglée au premier plan" : "Fenêtre détachée du premier plan");
}
