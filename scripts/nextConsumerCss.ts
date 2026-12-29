import fs from "node:fs";
import { transform } from "lightningcss";

/** Lowers a stylesheet as a Next.js build does, for the `next` e2e project: nextConsumerCss.ts <input> <output>. */

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error("usage: tsx scripts/nextConsumerCss.ts <input.css> <output.css>");
  process.exit(1);
}

// lightningcss encodes a browser version as major << 16 | minor << 8
const version = (major: number, minor = 0) => (major << 16) | (minor << 8);
const targets = { chrome: version(111), edge: version(111), firefox: version(111), safari: version(16, 4) };

const { code, warnings } = transform({
  filename: input,
  code: fs.readFileSync(input),
  targets,
  minify: true,
});
for (const warning of warnings) console.warn(`${input}: ${warning.message}`);
fs.writeFileSync(output, code);
