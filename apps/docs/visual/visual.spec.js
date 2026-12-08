import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

// One screenshot per story, per mode (light, dark), per engine (chromium, webkit).
// Needs a built Storybook: pnpm --filter @iodisui/docs build. Run only in CI (Linux); see .github/workflows/ci.yml.
const index = JSON.parse(readFileSync(new URL("../storybook-static/index.json", import.meta.url), "utf8"));
const stories = Object.values(index.entries).filter((e) => e.type === "story");

// Interaction states are driven by a story-name suffix, with real input, like .storybook/test-runner.js.
async function drive(page, id) {
  if (id.endsWith("--hover") || id.endsWith("--pressed")) {
    await page.locator(".io-link, .io-button").first().hover();
    if (id.endsWith("--pressed")) await page.mouse.down();
    await page.waitForTimeout(300); // colour transition
  } else if (id.endsWith("--keyboard-focus")) {
    await page.keyboard.press("Tab");
  }
}

test.skip(process.platform !== "linux" && !process.env.CI, "Baselines are generated and compared on Linux CI only.");

for (const story of stories) {
  for (const mode of ["light", "dark"]) {
    test(`${story.id} · ${mode}`, async ({ page }) => {
      await page.goto(`/iframe.html?id=${story.id}&viewMode=story&globals=mode:${mode}`);
      await page.locator("#storybook-root > *").first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.mouse.move(0, 0);
      await drive(page, story.id);
      await expect(page).toHaveScreenshot(`${story.id}-${mode}.png`);
    });
  }
}
