import { parse } from "node-html-parser";

export type NowelEntry = { label: string; url: string };
export type NowelChapter = { title: string; entries: NowelEntry[] };
export type NowelReading = { title: string; banner: string | null; chapters: NowelChapter[] };

const BASE = "https://www.dofuspourlesnoobs.com";

function clean(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function stripTrailingDot(value: string): string {
  return value.replace(/\s*\.$/, "").trim();
}

export function parseNowelPage(html: string): NowelReading {
  const root = parse(html);
  const nodes = root.querySelectorAll("h1, h2, h3, h4, h5, a");
  const chapters: NowelChapter[] = [];
  let inSection = false;
  let current: NowelChapter | null = null;
  let title = "";
  for (const node of nodes) {
    const tag = node.tagName.toLowerCase();
    const text = clean(node.text);
    if (tag === "h1" || tag === "h2") {
      if (!title && text) title = text;
      continue;
    }
    if (tag === "h3") {
      if (/liste des qu/i.test(text)) {
        inSection = true;
        current = { title: text.replace(/^[IVX]+\s*-\s*/, ""), entries: [] };
        chapters.push(current);
      } else if (inSection) {
        inSection = false;
      }
      continue;
    }
    if (!inSection) continue;
    if (tag === "h4" || tag === "h5") {
      current = { title: text, entries: [] };
      chapters.push(current);
      continue;
    }
    const href = node.getAttribute("href") ?? "";
    const label = stripTrailingDot(text);
    if (!current || !href.endsWith(".html") || label.length < 2) continue;
    const url = href.startsWith("http") ? href : `${BASE}${href.startsWith("/") ? "" : "/"}${href}`;
    if (current.entries.some((entry) => entry.url === url)) continue;
    current.entries.push({ label, url });
  }
  const bannerMatch = clean(root.text).match(/Zone ouverte[^.]{0,60}\d{4}/i);
  return {
    title: title || "Île de Nowel",
    banner: bannerMatch ? bannerMatch[0] : null,
    chapters: chapters.filter((chapter) => chapter.entries.length > 0),
  };
}
