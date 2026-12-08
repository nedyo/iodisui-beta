import { injectAxe, checkA11y } from "axe-playwright";
import { getStoryContext } from "@storybook/test-runner";

/** @type {import('@storybook/test-runner').TestRunnerConfig} */
export default {
  async preVisit(page) {
    await injectAxe(page);
    // A real key press resets the page to keyboard modality, so :focus-visible does not depend on the previous story's pointer use.
    await page.keyboard.press("Shift");
  },
  async postVisit(page, context) {
    const { parameters } = await getStoryContext(page, context);
    if (parameters.pointerState) await assertPointerState(page, parameters.pointerState);
    // 0 violations in every story, in light and dark.
    for (const mode of ["light", "dark"]) {
      await page.evaluate((m) => document.documentElement.setAttribute("data-mode", m), mode);
      await checkA11y(page, "#storybook-root", { detailedReport: true });
    }
  },
};

// Real pointer input, then the resolved colour must equal the hover token (pressed uses the hover colour, S4).
async function assertPointerState(page, state) {
  const link = page.locator(".io-link").first();
  const colour = (token) =>
    page.evaluate((t) => {
      const probe = document.createElement("span");
      probe.style.color = `var(${t})`;
      document.body.append(probe);
      const c = getComputedStyle(probe).color;
      probe.remove();
      return c;
    }, token);
  const current = () => link.evaluate((el) => getComputedStyle(el).color);
  await page.mouse.move(0, 0); // the pointer may still be over the link from the previous story
  await page.waitForTimeout(300); // colour transition (fast)
  const rest = await current();
  const hover = await colour("--io-context-link-hover");
  if (rest === hover) throw new Error("default and hover colours are identical; the state cannot be asserted");
  await link.hover();
  if (state === "pressed") await page.mouse.down();
  await page.waitForFunction(
    ([sel, want]) => getComputedStyle(document.querySelector(sel)).color === want,
    [".io-link", hover],
  );
  if (state === "pressed" && !(await link.evaluate((el) => el.matches(":active")))) {
    throw new Error("link is not :active while the pointer is down");
  }
  if (state === "pressed") await page.mouse.up();
}
