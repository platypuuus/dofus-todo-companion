export const REPOSITORY = "platypuuus/dofus-todo-companion";

export function isSemver(value: string): boolean {
  return /^\d+\.\d+\.\d+$/.test(value);
}

export function installerName(version: string): string {
  return `dofus-todo-companion_${version}_x64-setup.exe`;
}

export function installerUrl(version: string): string {
  return `https://github.com/${REPOSITORY}/releases/download/v${version}/${installerName(version)}`;
}

export type UpdateManifest = {
  version: string;
  notes: string;
  pub_date: string;
  platforms: Record<string, { signature: string; url: string }>;
};

export function buildManifest(version: string, notes: string, signature: string, date: Date): UpdateManifest {
  return {
    version,
    notes,
    pub_date: date.toISOString(),
    platforms: { "windows-x86_64": { signature: signature.trim(), url: installerUrl(version) } },
  };
}

export function setJsonVersion(content: string, version: string): string {
  const data = JSON.parse(content) as { version: string };
  data.version = version;
  return `${JSON.stringify(data, null, 2)}\n`;
}

export function setCargoVersion(content: string, version: string): string {
  const updated = content.replace(/(\[package\][^[]*?\nversion = ")[^"]+(")/, `$1${version}$2`);
  if (updated === content && !content.includes(`version = "${version}"`)) throw new Error("Cargo.toml : version du paquet introuvable");
  return updated;
}

export function isNewerVersion(candidate: string, current: string): boolean {
  const a = candidate.split(".").map(Number);
  const b = current.split(".").map(Number);
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) return a[index] > b[index];
  }
  return false;
}

export function setLockVersion(content: string, version: string): string {
  const data = JSON.parse(content) as { version: string; packages: Record<string, { version?: string }> };
  data.version = version;
  if (data.packages[""]) data.packages[""].version = version;
  return `${JSON.stringify(data, null, 2)}\n`;
}
