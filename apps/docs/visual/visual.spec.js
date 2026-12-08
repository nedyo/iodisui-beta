import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

// One screenshot per story, per mode (light, dark), per engine (chromium, webkit).
// Needs a built Storybook: pnpm --filter @iodisui/docs build. Run only in CI (Linux); see .github/workflows/ci.yml.
const index = JSON.parse(readFileSync(new URL("../storybook-static/index.json", import.meta.url), "utf8"));
const stories = Object.values(index.entries).filter((e) => e.type === "story");

// Interaction states are driven by a story-name suffix, with real input, like .storybook/test-runner.js.
// Every wait is a condition, not a time: with maxDiffPixels 0, a press that lands mid-transition made the
// pressed capture differ by one anti-aliased pixel between runs (issue #4).
async function drive(page, id) {
  if (id.endsWith("--hover") || id.endsWith("--pressed")) {
    const target = page.locator(".io-link").first();
    await target.hover();
    await settle(page);
    if (id.endsWith("--pressed")) {
      await page.mouse.down();
      if (!(await target.evaluate((el) => el.matches(":active")))) throw new Error("target is not :active while the pointer is down");
      await settle(page);
    }
    await assertLinkColour(target);
  } else if (id.endsWith("--keyboard-focus")) {
    await page.keyboard.press("Tab");
  }
}

// No transition or animation is running, and the settled state has been painted (two frames).
async function settle(page) {
  await page.waitForFunction(() => document.getAnimations().length === 0);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

// Link only: the resolved colour equals the hover token (pressed uses the hover colour, S4), as assertPointerState does.
async function assertLinkColour(target) {
  const state = await target.evaluate((el) => {
    if (!el.matches(".io-link")) return null;
    const probe = document.createElement("span");
    probe.style.color = "var(--io-context-link-hover)";
    document.body.append(probe);
    const want = getComputedStyle(probe).color;
    probe.remove();
    return { want, got: getComputedStyle(el).color };
  });
  if (state && state.got !== state.want) throw new Error(`link colour ${state.got} is not the hover token ${state.want}`);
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
