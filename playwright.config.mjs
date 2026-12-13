import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './test/browser', testMatch: '*.spec.mjs', workers: 1,
  use: { baseURL: 'http://127.0.0.1:4175', launchOptions: { args: ['--disable-logging'] } },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', timeout: 60_000, use: { browserName: 'webkit', launchOptions: {} }, testMatch: ['advanced-controls.spec.mjs', 'alert.spec.mjs', 'anchor.spec.mjs', 'avatar-group.spec.mjs', 'business-controls.spec.mjs', 'business-boundaries.spec.mjs', 'audit-advanced-regressions.spec.mjs', 'audit-boundary-regressions.spec.mjs', 'audit-regressions.spec.mjs', 'button.spec.mjs', 'component-comparison.spec.mjs', 'comparison-audit-*.spec.mjs', 'component-upgrades.spec.mjs', 'date-picker.spec.mjs', 'divider.spec.mjs', 'editor-workspace.spec.mjs', 'gallery-shell.spec.mjs', 'header.spec.mjs', 'icon.spec.mjs', 'image-fit.spec.mjs', 'mobile.spec.mjs', 'mobile-*-extra.spec.mjs', 'prototype-editor.spec.mjs', 'table-range-selection.spec.mjs', 'workflow-controls.spec.mjs'] },
  ],
  webServer: { command: 'node scripts/serve-examples.mjs', url: 'http://127.0.0.1:4175/test/browser/expandable.html', env: { HAIYUE_EXAMPLES_PORT: '4175' }, reuseExistingServer: !process.env.CI },
  outputDir: '.artifacts/browser-tests', reporter: [['list']],
});
