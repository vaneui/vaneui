import resolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import esbuild from "rollup-plugin-esbuild";
import MagicString from "magic-string";
import glob from "fast-glob";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pkg = require("./package.json");

const deps = [
  ...Object.keys(pkg.dependencies || {}),
  ...Object.keys(pkg.peerDependencies || {}),
];

const external = deps.length
  ? new RegExp(`^(${deps.join("|")})(/|$)`)
  : undefined;

const entries = await glob([
  "src/index.ts",
  "src/components/ui/*/index.ts",
  "src/components/ui/typography/index.ts",
  // for the ./text, ./title, ... subpath exports; common/ is internal and no entry
  "src/components/ui/typography/*/index.ts",
  "!src/components/ui/typography/common/index.ts",
  "src/components/ui/props/index.ts",
  "src/components/themeContext.tsx",
  "src/components/ui/layout.tsx",
]);

/* React itself, whose hooks and context run on the client only. The JSX runtime does not count. */
const RUNTIME_REACT_IMPORT = /\bfrom\s*['"]react['"]|\bimport\s*['"]react['"]|\brequire\(\s*['"]react['"]\s*\)/;

/** 'use client' only on chunks that import React itself, so a Server Component can read `defaultTheme`. */
function useClientPlugin() {
  return {
    name: "use-client",
    renderChunk(code) {
      if (RUNTIME_REACT_IMPORT.test(code)) {
        const s = new MagicString(code);
        s.prepend("'use client';\n");
        return { code: s.toString(), map: s.generateMap({ hires: true }) };
      }
      return null;
    },
  };
}

export default [
  {
    input: entries,
    external,
    output: [
      {
        format: "cjs",
        dir: "dist/cjs",
        entryFileNames: "[name].cjs",
        preserveModules: true,
        preserveModulesRoot: "src",
        sourcemap: true,
      },
      {
        format: "esm",
        dir: "dist/esm",
        entryFileNames: "[name].mjs",
        preserveModules: true,
        preserveModulesRoot: "src",
        sourcemap: true,
      },
    ],
    plugins: [
      resolve(),
      commonjs(),
      esbuild({
        sourceMap: true,
        tsconfig: "./tsconfig.build.json",
      }),
      useClientPlugin(),
    ],
    onwarn(warning, warn) {
      if (warning.code === "MODULE_LEVEL_DIRECTIVE") return;
      warn(warning);
    },
  },
];
