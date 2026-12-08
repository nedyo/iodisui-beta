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
    if (parameters.keyboard) await assertKeyboard(page, parameters.keyboard);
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

// Real Tab and Enter: the link is reached, shows the focus ring, and Enter navigates.
async function assertKeyboard(page, kind) {
  await page.evaluate(() => { document.activeElement?.blur(); history.replaceState(null, "", location.pathname + location.search); });
  await page.keyboard.press("Tab");
  const ring = await page.evaluate(() => {
    const a = document.querySelector(".io-link");
    const cs = getComputedStyle(a);
    return { focused: document.activeElement === a, visible: a.matches(":focus-visible"), outline: cs.outlineStyle, width: parseFloat(cs.outlineWidth), shadow: cs.boxShadow };
  });
  if (!ring.focused) throw new Error("Tab did not reach the link");
  if (!ring.visible || ring.outline !== "solid" || !(ring.width > 0) || ring.shadow === "none") {
    throw new Error(`focus ring not visible: ${JSON.stringify(ring)}`);
  }
  if (kind === "enter") {
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => location.hash === "#terms");
    await page.evaluate(() => history.replaceState(null, "", location.pathname + location.search));
  }
}
