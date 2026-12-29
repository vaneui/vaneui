import fs from "node:fs";
import path from "node:path";
import glob from "fast-glob";

/** Writes a .d.mts and a .d.cts for every .d.ts: node16 resolution needs explicit extensions in each. */

// matches relative specifiers including bare "." / ".." directory imports
const SPECIFIER_RE = /(\bfrom\s*|\bimport\s*\(\s*)(['"])(\.\.?(?:\/[^'"]+)?)\2/g;

const rewriteSpecifiers = (code: string, fileDir: string, runtimeExt: string): string =>
  code.replace(SPECIFIER_RE, (match, prefix: string, quote: string, spec: string) => {
    if (/\.[cm]?js$/.test(spec)) {
      return match; // already extensionful
    }
    const abs = path.resolve(fileDir, spec);
    if (fs.existsSync(`${abs}.d.ts`)) {
      return `${prefix}${quote}${spec}${runtimeExt}${quote}`;
    }
    if (fs.existsSync(path.join(abs, "index.d.ts"))) {
      return `${prefix}${quote}${spec}/index${runtimeExt}${quote}`;
    }
    // tsc resolved every real import, so this can only be text inside a comment
    console.warn(`generateDualTypes: leaving unresolvable specifier "${spec}" in ${fileDir} untouched (comment text?)`);
    return match;
  });

const dtsFiles = await glob(["dist/types/**/*.d.ts"]);

if (dtsFiles.length === 0) {
  throw new Error("generateDualTypes: no .d.ts files found under dist/types — run tsc declaration emit first");
}

for (const dts of dtsFiles) {
  const abs = path.resolve(dts);
  const dir = path.dirname(abs);
  const source = fs.readFileSync(abs, "utf8");

  fs.writeFileSync(abs.replace(/\.d\.ts$/, ".d.mts"), rewriteSpecifiers(source, dir, ".mjs"));
  fs.writeFileSync(abs.replace(/\.d\.ts$/, ".d.cts"), rewriteSpecifiers(source, dir, ".cjs"));
}

console.log(`Generated ${dtsFiles.length} .d.mts and ${dtsFiles.length} .d.cts declaration variants`);

/** TypeScript cannot read a CSS file, and version 6 reports a side-effect import it cannot resolve. */
for (const ext of [".d.mts", ".d.cts"]) {
  fs.writeFileSync(path.resolve(`dist/types/stylesheet${ext}`), "export {};\n");
}

console.log("Generated the stylesheet declarations (stylesheet.d.mts, stylesheet.d.cts)");
