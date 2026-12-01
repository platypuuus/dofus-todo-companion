export type SeriesIconSource = { url: string; page: string | null };

export function parseSeriesIcons(text: string): Map<string, SeriesIconSource> {
  const icons = new Map<string, SeriesIconSource>();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const [seriesId, url, page] = line.split("|");
    if (!seriesId || !url) throw new Error(`Invalid series icon line: ${line}`);
    icons.set(seriesId, { url, page: page || null });
  }
  return icons;
}
