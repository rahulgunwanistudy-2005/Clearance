import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const scripts = resolve(__dirname, "../../Assets/Scripts");
const core = join(scripts, "Core");

function tsFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? tsFiles(p) : p.endsWith(".ts") ? [p] : [];
  });
}

/** Every kind of import a file can make, with comments removed first. */
function imports(file: string): string[] {
  const src = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "");
  const re = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*|requireType\s*\(\s*|requireAsset\s*\(\s*)["'`]([^"'`]+)["'`]/g;
  return [...src.matchAll(re)].map((m) => m[1]);
}

describe("blind engine", () => {
  it("Core imports nothing outside Core", () => {
    const files = tsFiles(core);
    expect(files.length).toBeGreaterThan(14);
    for (const f of files) {
      for (const i of imports(f)) {
        expect(i.startsWith("."), `${relative(scripts, f)} imports ${i}`).toBe(true);
        const target = resolve(dirname(f), i);
        expect(target.startsWith(core + "/"), `${relative(scripts, f)} imports ${i}`).toBe(true);
      }
    }
  });
  it("Core uses no Lens Studio globals", () => {
    const banned = /\b(BaseScriptComponent|SceneObject|getSceneObject|global\.|script\.|print\(|vec3\b|quat\b|@component|MeshBuilder|performance\.|process\.)/;
    for (const f of tsFiles(core)) {
      const code = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
      expect(banned.test(code), relative(scripts, f)).toBe(false);
    }
  });
  it("only the stand-in itself and LEAF tests may mention StandInWire", () => {
    for (const f of tsFiles(scripts)) {
      const rel = relative(scripts, f);
      if (rel === "StandIn/StandInWire.ts" || rel.startsWith("Tests/")) continue;
      for (const i of imports(f)) expect(i.includes("StandInWire"), `${rel} imports ${i}`).toBe(false);
      expect(/StandInWire/.test(readFileSync(f, "utf8")), rel).toBe(false);
    }
  });
  it("no string in the Lens says safe", () => {
    for (const f of tsFiles(scripts)) {
      const strings = [...readFileSync(f, "utf8").matchAll(/(["'`])((?:(?!\1).)*)\1/g)].map((m) => m[2]);
      for (const s of strings) expect(/\bsafe(ly|ty|r|st)?\b/i.test(s), `${relative(scripts, f)}: ${s}`).toBe(false);
    }
  });
});
