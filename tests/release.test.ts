import { describe, expect, it } from "vitest";
import { buildManifest, installerUrl, isNewerVersion, isSemver, setCargoVersion, setJsonVersion, setLockVersion } from "../tools/release/release-lib.ts";

describe("release", () => {
  it("accepts only x.y.z versions", () => {
    expect(isSemver("0.2.0")).toBe(true);
    expect(isSemver("v0.2.0")).toBe(false);
    expect(isSemver("0.2")).toBe(false);
  });

  it("builds the updater manifest pointing at the release asset", () => {
    const manifest = buildManifest("0.2.0", "moc_notes", "moc_signature\n", new Date("2026-12-01T10:00:00Z"));
    expect(manifest).toEqual({
      version: "0.2.0",
      notes: "moc_notes",
      pub_date: "2026-12-01T10:00:00.000Z",
      platforms: { "windows-x86_64": { signature: "moc_signature", url: installerUrl("0.2.0") } },
    });
    expect(installerUrl("0.2.0")).toBe(
      "https://github.com/platypuuus/dofus-todo-companion/releases/download/v0.2.0/dofus-todo-companion_0.2.0_x64-setup.exe",
    );
  });

  it("orders versions numerically", () => {
    expect(isNewerVersion("0.10.0", "0.9.9")).toBe(true);
    expect(isNewerVersion("0.2.0", "0.2.0")).toBe(false);
    expect(isNewerVersion("0.1.9", "0.2.0")).toBe(false);
  });

  it("bumps the lockfile root versions", () => {
    const lock = JSON.parse(setLockVersion('{"version":"0.1.0","packages":{"":{"version":"0.1.0"},"node_modules/moc_dep":{"version":"0.1.0"}}}', "0.2.0"));
    expect(lock.version).toBe("0.2.0");
    expect(lock.packages[""].version).toBe("0.2.0");
    expect(lock.packages["node_modules/moc_dep"].version).toBe("0.1.0");
  });

  it("bumps the package version only", () => {
    const cargo = '[package]\nname = "moc_app"\nversion = "0.1.0"\n\n[dependencies]\nmoc_dep = { version = "2" }\n';
    expect(setCargoVersion(cargo, "0.2.0")).toBe(cargo.replace('version = "0.1.0"', 'version = "0.2.0"'));
    expect(JSON.parse(setJsonVersion('{"name":"moc_app","version":"0.1.0"}', "0.2.0"))).toEqual({ name: "moc_app", version: "0.2.0" });
  });
});
