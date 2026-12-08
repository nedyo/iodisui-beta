import { expect, test, type Page } from "@playwright/test";

// The Button checks run on the registry-installed @iodis/button (components/ui/button.tsx) with real key presses.
const count = (page: Page, id: string) => page.getByTestId(id);
const save = (page: Page) => page.getByRole("button", { name: "Запази промените" });
const tabTo = async (page: Page, name: string) => {
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    if (await page.getByRole("button", { name }).evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error(`Tab did not reach "${name}"`);
};

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(save(page)).toBeVisible();
});

test("Tab skips native disabled, reaches aria-disabled, and shows the two-band focus ring", async ({ page }) => {
  const order: string[] = [];
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("Tab");
    order.push(await page.evaluate(() => document.activeElement?.textContent || document.activeElement?.getAttribute("aria-label") || ""));
  }
  expect(order).toEqual(["условията за ползване", "Запази промените", "Архивирай", "Име", "Изпрати"]);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  const archive = page.getByRole("button", { name: "Архивирай" });
  await expect(archive).toBeFocused();
  await expect(archive).toHaveCSS("outline-style", "solid");
  await expect(archive).toHaveCSS("outline-width", "2px");
  await expect(archive).not.toHaveCSS("box-shadow", "none");
});

test("Enter activates an enabled button exactly once", async ({ page }) => {
  await tabTo(page, "Запази промените");
  await page.keyboard.press("Enter");
  await expect(count(page, "saved")).toHaveText("1");
});

test("Space activates an enabled button exactly once", async ({ page }) => {
  await tabTo(page, "Запази промените");
  await page.keyboard.press("Space");
  await expect(count(page, "saved")).toHaveText("1");
});

test("aria-disabled: Enter, Space, pointer and implicit submission do nothing", async ({ page }) => {
  await tabTo(page, "Архивирай");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: "Архивирай" }).click({ force: true }); // Playwright waits on aria-disabled; force still sends a real click
  await page.getByLabel("Име").fill("Мария");
  await page.keyboard.press("Enter"); // implicit submission through the aria-disabled submit button
  await tabTo(page, "Изпрати");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await expect(count(page, "guarded")).toHaveText("0");
  await expect(count(page, "submitted")).toHaveText("0");
});

test("native disabled: not focusable and a click does nothing", async ({ page }) => {
  const remove = page.getByRole("button", { name: "Изтрий" });
  await expect(remove).toBeDisabled();
  await remove.click({ force: true });
  await expect(remove).not.toBeFocused();
  await expect(count(page, "guarded")).toHaveText("0");
});

test("Button takes the primary action tokens at rest and on hover", async ({ page }) => {
  const colours = () =>
    page.evaluate(() => {
      const probe = document.createElement("span");
      const resolve = (t: string) => {
        probe.style.color = `var(${t})`;
        return getComputedStyle(probe).color;
      };
      document.body.append(probe);
      const out = {
        rest: resolve("--io-context-action-primary-bg-default"),
        hover: resolve("--io-context-action-primary-bg-hover"),
        text: resolve("--io-context-action-primary-text"),
      };
      probe.remove();
      return out;
    });
  const want = await colours();
  expect(want.rest).not.toBe(want.hover);
  await expect(save(page)).toHaveCSS("background-color", want.rest);
  await expect(save(page)).toHaveCSS("color", want.text);
  await save(page).hover();
  await expect(save(page)).toHaveCSS("background-color", want.hover);
});
