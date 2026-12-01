import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { ROOT } from "../import/paths.ts";
import { buildManifest, installerName, isNewerVersion, isSemver, setCargoVersion, setJsonVersion, setLockVersion } from "./release-lib.ts";

const version = process.argv[2] ?? "";
const notes = process.argv[3] ?? `Version ${version}`;
const keyPath = process.env.TAURI_SIGNING_PRIVATE_KEY_PATH ?? join(homedir(), ".tauri", "dofus-todo-companion.key");
const npmCli = process.env.npm_execpath;
const tauriCli = join(ROOT, "node_modules", "@tauri-apps", "cli", "tauri.js");

function run(command: string, args: string[], env: NodeJS.ProcessEnv = process.env): string {
  return execFileSync(command, args, { cwd: ROOT, env, stdio: ["ignore", "pipe", "inherit"] }).toString();
}

function node(script: string, args: string[], env: NodeJS.ProcessEnv = process.env): void {
  execFileSync(process.execPath, [script, ...args], { cwd: ROOT, env, stdio: "inherit" });
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

if (!isSemver(version)) fail("Usage : npm run release -- <x.y.z> [notes]");
if (!existsSync(keyPath)) fail(`Clé de signature introuvable : ${keyPath}`);
if (!npmCli) fail("Lancer le script avec npm run release.");
if (run("git", ["status", "--porcelain"]).trim() !== "") fail("Le dépôt contient des modifications non commitées.");
if (run("git", ["rev-parse", "--abbrev-ref", "HEAD"]).trim() !== "main") fail("La publication se fait depuis main.");
if (run("git", ["tag", "--list", `v${version}`]).trim() !== "") fail(`Le tag v${version} existe déjà.`);

const files = {
  pkg: join(ROOT, "package.json"),
  lock: join(ROOT, "package-lock.json"),
  conf: join(ROOT, "src-tauri", "tauri.conf.json"),
  cargo: join(ROOT, "src-tauri", "Cargo.toml"),
};
const current = (JSON.parse(readFileSync(files.conf, "utf8")) as { version: string }).version;
if (!isNewerVersion(version, current)) fail(`La version ${version} doit être supérieure à ${current}.`);

for (const script of ["typecheck", "lint", "test"]) node(npmCli, ["run", script]);

const versionFiles = ["package.json", "package-lock.json", "src-tauri/tauri.conf.json", "src-tauri/Cargo.toml", "src-tauri/Cargo.lock"];
let committed = false;
try {
  writeFileSync(files.pkg, setJsonVersion(readFileSync(files.pkg, "utf8"), version));
  writeFileSync(files.lock, setLockVersion(readFileSync(files.lock, "utf8"), version));
  writeFileSync(files.conf, setJsonVersion(readFileSync(files.conf, "utf8"), version));
  writeFileSync(files.cargo, setCargoVersion(readFileSync(files.cargo, "utf8"), version));

  node(tauriCli, ["build"], {
    ...process.env,
    TAURI_SIGNING_PRIVATE_KEY: readFileSync(keyPath, "utf8"),
    TAURI_SIGNING_PRIVATE_KEY_PASSWORD: process.env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD ?? "",
  });

  const nsisDir = join(ROOT, "src-tauri", "target", "release", "bundle", "nsis");
  const built = readdirSync(nsisDir).find((name) => name.includes(`_${version}_`) && name.endsWith("-setup.exe"));
  if (!built) throw new Error(`Installeur ${version} introuvable dans ${nsisDir}`);

  const outDir = join(ROOT, "src-tauri", "target", "release", "publish", version);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const installer = join(outDir, installerName(version));
  copyFileSync(join(nsisDir, built), installer);
  const signature = readFileSync(join(nsisDir, `${built}.sig`), "utf8");
  const manifest = join(outDir, "latest.json");
  writeFileSync(manifest, `${JSON.stringify(buildManifest(version, notes, signature, new Date()), null, 2)}\n`);

  run("git", ["add", ...versionFiles]);
  run("git", ["commit", "-m", `chore(release): v${version}`]);
  committed = true;
  run("git", ["tag", `v${version}`]);
  run("git", ["push", "origin", "main", `v${version}`]);
  run("gh", ["release", "create", `v${version}`, installer, manifest, "--title", `v${version}`, "--notes", notes]);
} catch (error) {
  if (committed) {
    console.error(`Échec après le commit de version. Relancer à la main : git push origin main v${version}, puis gh release create.`);
  } else {
    run("git", ["checkout", "--", ...versionFiles]);
    console.error("Échec avant le commit : fichiers de version restaurés.");
  }
  fail(String(error));
}

console.log(`Version ${version} publiée.`);
