export type DuffusEntry = { kind: "quest"; slug: string; label: string } | { kind: "label"; label: string };

export type DuffusChapter = { group: string; title: string; entries: DuffusEntry[] };

export type DuffusGuide = { slug: string; title: string; dofusLabel: string | null; chapters: DuffusChapter[] };

export type DuffusReading = { readAt: string | null; source: string | null; guides: DuffusGuide[] };

export function parseDuffusGuides(text: string): DuffusReading {
  const reading: DuffusReading = { readAt: null, source: null, guides: [] };
  let guide: DuffusGuide | null = null;
  let chapter: DuffusChapter | null = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith("#READ ")) {
      const [date, source] = line.slice(6).split(" ");
      reading.readAt = date ?? null;
      reading.source = source ?? null;
      continue;
    }
    if (line.startsWith("#G ")) {
      const [slug, title, dofusLabel] = line.slice(3).split("|");
      guide = { slug, title: title ?? slug, dofusLabel: dofusLabel ? dofusLabel : null, chapters: [] };
      chapter = null;
      reading.guides.push(guide);
      continue;
    }
    if (!guide) throw new Error(`Entry outside of a guide: ${line}`);
    if (line.startsWith("#C ")) {
      const [group, title] = line.slice(3).split("|");
      chapter = { group: group ?? "", title: title ?? "", entries: [] };
      guide.chapters.push(chapter);
      continue;
    }
    if (!chapter) throw new Error(`Entry outside of a chapter: ${line}`);
    if (line.startsWith("q:")) {
      const [slug, ...label] = line.slice(2).split("|");
      chapter.entries.push({ kind: "quest", slug, label: label.join("|") || slug });
      continue;
    }
    if (line.startsWith("n:")) {
      const label = line.slice(2).trim();
      if (label) chapter.entries.push({ kind: "label", label });
      continue;
    }
    throw new Error(`Unknown line: ${line}`);
  }
  return reading;
}
