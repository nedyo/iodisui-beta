import { injectAxe, checkA11y } from "axe-playwright";

/** @type {import('@storybook/test-runner').TestRunnerConfig} */
export default {
  async preVisit(page) {
    await injectAxe(page);
  },
  async postVisit(page) {
    // 0 violations in every story, in light and dark.
    for (const mode of ["light", "dark"]) {
      await page.evaluate((m) => document.documentElement.setAttribute("data-mode", m), mode);
      await checkA11y(page, "#storybook-root", { detailedReport: true });
    }
  },
};
