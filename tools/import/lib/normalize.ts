export function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function duffusSlugFromName(value: string): string {
  return normalizeName(value).replace(/\s+/g, "-");
}

export function duffusSlugFromDofusDbSlug(slug: string): string {
  return duffusSlugFromName(slug);
}
