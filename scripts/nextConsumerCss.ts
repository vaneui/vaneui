import fs from "node:fs";
import { transform } from "lightningcss";

/**
 * Compiles a stylesheet the way a Next.js app's bundler passes it to the browser: through
 * lightningcss with Next.js's default browser targets (Chrome, Edge and Firefox 111, Safari 16.4)
 * and nothing excluded. The e2e harness runs the `next` project on the result
 * (`e2e/fixtures/next-output.css`, from the Tailwind-consumer build), because this step rewrites
 * what Tailwind's own build leaves alone: for these targets `:dir(rtl)` becomes a `:lang()` list of
 * right-to-left languages, which a right-to-left region whose `lang` is another language never
 * matches, and `light-dark()` becomes custom properties keyed to `color-scheme`.
 *
 *   tsx scripts/nextConsumerCss.ts <input.css> <output.css>
 */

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
