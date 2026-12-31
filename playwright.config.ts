import { defineConfig } from '@playwright/test';

// Declare the custom fixture option used by e2e/base.ts
type TestOptions = { harnessPage: string };

// prebuilt: the full suite. tailwind: the dual-pipeline specs. firefox and webkit: the behavior-critical ones.

// Specs that run on both CSS builds, the prebuilt sheet and a consumer's Tailwind, to catch where they differ.
const DUAL_PIPELINE_SPECS = /(css-noise-audit|computed-styles|filled-contrast|checked-toggle-contrast|placeholder-contrast|tint-contrast|dark-mode|rtl|layout-additions|card-compound|table-appearance|classname-responsive|text-run|quick-additions|skeleton|segmented-control|radius|panel-type|scroll-effects|anchor-effects|seed-colors|field-states|numbers-dividers|list-markers|block-layout-props|design-defaults|phone-widths|contrast-sweep|forced-colors|print|focus-ring-clip|focus-ring-contrast|portal-context|native-states|disabled-tooltip|context-matrix|design-tokens|text-roles|system-scheme|relative-color-supports|b-surfaces|b-sizes|b-hover|system-colors|elevation|token-export|status-marks|table-caption|warning-segments|alert-tint|focus-transition|filled-typography|control-placement|fill-parts|width-columns)\.spec\.ts$/;

// Specs whose rules a Next.js build rewrites: :dir() and light-dark() are lowered for older browsers.
const NEXT_PIPELINE_SPECS = /[\\/](rtl|system-scheme|alert-tint)\.spec\.ts$/;

// Specs of what engines do differently: placing popups, focus order, wrapping, heights in a row, disabled controls.
const CROSS_ENGINE_SPECS = /[\\/](menu|overlay|z-index-stacking|top-layer|phone-widths|popup-keyboard|popup-edges|disabled-tooltip|relative-color-supports|b-hover|warning-segments|focus-ring-clip|skeleton|popup-pointer|submenu|numbers-dividers|list-markers)\.spec\.ts$/;

export default defineConfig<TestOptions>({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Half the cores on CI, so the preview server isn't starved.
  workers: process.env.CI ? '50%' : '100%',
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    // 4173 = vite preview default; avoids local Next.js/CRA :3000 collisions.
    baseURL: 'http://localhost:4173',
  },
  projects: [
    {
      name: 'prebuilt',
      // Full Chromium: headless-shell breaks :hover on Linux CI. Not for firefox and webkit, which have no channel.
      use: { channel: 'chromium', harnessPage: '/test.html' },
    },
    {
      name: 'tailwind',
      use: { channel: 'chromium', harnessPage: '/test-tailwind.html' },
      testMatch: DUAL_PIPELINE_SPECS,
    },
    {
      name: 'next',
      use: { channel: 'chromium', harnessPage: '/test-next.html' },
      testMatch: NEXT_PIPELINE_SPECS,
    },
    {
      name: 'firefox',
      use: { browserName: 'firefox', harnessPage: '/test.html' },
      testMatch: CROSS_ENGINE_SPECS,
    },
    {
      name: 'webkit',
      use: { browserName: 'webkit', harnessPage: '/test.html' },
      testMatch: CROSS_ENGINE_SPECS,
    },
  ],
  webServer: {
    command: 'npm run e2e:serve',
    // `port` alone checks for an open socket, so another dev server on it would be reused.
    url: 'http://localhost:4173/test.html',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
