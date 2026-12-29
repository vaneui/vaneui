// Points git at .githooks after an install, so a push goes through scripts/check-push.mjs.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';

const HOOKS = '.githooks';

/** @param {string[]} args */
const git = (...args) => spawnSync('git', args, { encoding: 'utf8' }).stdout?.trim();

/** Where this developer keeps hooks of their own, if anywhere. */
function ownHooks() {
  const configured = git('config', 'core.hooksPath');
  if (configured) return configured === HOOKS ? undefined : configured;
  const folder = git('rev-parse', '--git-path', 'hooks');
  if (!folder || !existsSync(folder)) return undefined;
  return readdirSync(folder).some((name) => !name.endsWith('.sample')) ? folder : undefined;
}

// Copied into another repository, the package has no .git of its own and must leave that one's hooks alone.
const isCheckout = existsSync('.git');
if (isCheckout && !process.env.CI) {
  const own = ownHooks();
  if (own) console.log(`Your git hooks stay in ${own}. Before a push, run npm run check:push.`);
  else git('config', 'core.hooksPath', HOOKS);
}
