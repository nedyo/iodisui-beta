import { defineConfig, devices } from "@playwright/test";

// Visual regression (Stage 0.4). Baselines are generated and compared only in CI on ubuntu-latest, so every
// engine and font renders identically. Snapshots live in visual/visual.spec.js-snapshots/<engine>/.
export default defineConfig({
  testDir: "./visual",
  snapshotPathTemplate: "{testDir}/{testFileName}-snapshots/{projectName}/{arg}{ext}",
  fullyParallel: true,
  workers: 2,
  retries: 0,
  reporter: [["list"], ["json", { outputFile: "visual-results/results.json" }]],
  outputDir: "visual-results/output",
  // threshold 0.01 catches a one-token colour change (the default 0.2 does not); the ratio allows anti-aliasing noise (#7).
  expect: { toHaveScreenshot: { threshold: 0.01, maxDiffPixelRatio: 0.001, animations: "disabled", caret: "hide" } },
  use: {
    baseURL: "http://127.0.0.1:6006",
    viewport: { width: 720, height: 320 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    trace: "off",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 720, height: 320 } } },
    { name: "webkit", use: { ...devices["Desktop Safari"], viewport: { width: 720, height: 320 } } },
  ],
  webServer: {
    command: "python3 -m http.server 6006 -d storybook-static -b 127.0.0.1",
    url: "http://127.0.0.1:6006/index.json",
    reuseExistingServer: !process.env.CI,
  },
});
