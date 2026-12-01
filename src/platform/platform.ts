import type { Db } from "../storage/db.ts";
import type { FetchLike } from "../collector/collector.ts";

export const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export async function openDb(): Promise<Db> {
  if (isTauri) {
    const { openTauriDb } = await import("../storage/tauri-db.ts");
    return openTauriDb();
  }
  const { openBrowserDb } = await import("../storage/browser-db.ts");
  return openBrowserDb();
}

export async function collectorFetch(): Promise<FetchLike> {
  if (isTauri) {
    const { fetch } = await import("@tauri-apps/plugin-http");
    return (url, init) => fetch(url, { signal: init?.signal });
  }
  return (url, init) => fetch(url, { signal: init?.signal });
}

export async function openExternal(url: string): Promise<void> {
  if (isTauri) {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    await openUrl(url);
    return;
  }
  window.open(url, "_blank", "noopener");
}

export async function copyText(text: string): Promise<void> {
  if (isTauri) {
    const { writeText } = await import("@tauri-apps/plugin-clipboard-manager");
    await writeText(text);
    return;
  }
  await navigator.clipboard.writeText(text);
}

export type WindowMode = "full" | "mini";

export const MINI_SIZE = { width: 320, height: 260 };

type Bounds = { x: number; y: number; width: number; height: number };

export async function readBounds(): Promise<Bounds | null> {
  if (!isTauri) return null;
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  const current = getCurrentWindow();
  const factor = await current.scaleFactor();
  const position = (await current.outerPosition()).toLogical(factor);
  const size = (await current.innerSize()).toLogical(factor);
  return { x: Math.round(position.x), y: Math.round(position.y), width: Math.round(size.width), height: Math.round(size.height) };
}

export async function applyBounds(bounds: Bounds, minSize: { width: number; height: number }): Promise<void> {
  if (!isTauri) return;
  const { getCurrentWindow, LogicalPosition, LogicalSize } = await import("@tauri-apps/api/window");
  const current = getCurrentWindow();
  await current.setMinSize(new LogicalSize(minSize.width, minSize.height));
  await current.setSize(new LogicalSize(bounds.width, bounds.height));
  await current.setPosition(new LogicalPosition(bounds.x, bounds.y));
}

export async function setAlwaysOnTop(value: boolean): Promise<void> {
  if (!isTauri) return;
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  await getCurrentWindow().setAlwaysOnTop(value);
}

export async function startDragging(): Promise<void> {
  if (!isTauri) return;
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  await getCurrentWindow().startDragging();
}

export async function minimizeWindow(): Promise<void> {
  if (!isTauri) return;
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  await getCurrentWindow().minimize();
}

export async function closeWindow(): Promise<void> {
  if (!isTauri) return;
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  await getCurrentWindow().close();
}

export async function focusWindow(): Promise<void> {
  if (!isTauri) return;
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  await getCurrentWindow().setFocus();
}

export type ShortcutHandlers = { toggleMini: () => void; toggleOnTop: () => void };

export const SHORTCUTS = { toggleMini: "CommandOrControl+Alt+D", toggleOnTop: "CommandOrControl+Alt+F" };

export async function registerShortcuts(handlers: ShortcutHandlers): Promise<() => void> {
  if (!isTauri) {
    const listener = (event: KeyboardEvent) => {
      if (!event.ctrlKey || !event.altKey) return;
      if (event.key.toLowerCase() === "d") handlers.toggleMini();
      if (event.key.toLowerCase() === "f") handlers.toggleOnTop();
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }
  const { register, unregister } = await import("@tauri-apps/plugin-global-shortcut");
  await unregister([SHORTCUTS.toggleMini, SHORTCUTS.toggleOnTop]).catch(() => undefined);
  await register(SHORTCUTS.toggleMini, (event) => {
    if (event.state === "Pressed") handlers.toggleMini();
  });
  await register(SHORTCUTS.toggleOnTop, (event) => {
    if (event.state === "Pressed") handlers.toggleOnTop();
  });
  return () => {
    void unregister([SHORTCUTS.toggleMini, SHORTCUTS.toggleOnTop]);
  };
}

export async function saveTextFile(name: string, content: string): Promise<void> {
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function pickTextFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.onchange = async () => {
      const file = input.files?.[0];
      resolve(file ? await file.text() : null);
    };
    input.click();
  });
}
