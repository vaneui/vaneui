import fs from "node:fs";
import path from "node:path";
import { addClassFallbacks, ignoreClassFallbacks } from "./classFallbacks";

/** Runs on `dist/ui.css` and `dist/vars.css`, given as arguments, right after Tailwind has written them. */

const STEPS: Record<string, (css: string) => string> = { "ui.css": addClassFallbacks, "vars.css": ignoreClassFallbacks };

for (const file of process.argv.slice(2)) {
  const step = STEPS[path.basename(file)];
  if (!step) throw new Error(`no class fallback step for ${file}`);
  fs.writeFileSync(file, step(fs.readFileSync(file, "utf8")));
}
