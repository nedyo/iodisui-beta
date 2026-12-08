import { expect, test } from "@playwright/test";

// The page is built from the registry-installed @iodis/theme and @iodis/link.
test("Link renders, takes the Link colour token and shows the focus ring on Tab", async ({ page }) => {
  await page.goto("/");
  const link = page.locator("a.io-link");
  await expect(link).toBeVisible();
  await expect(link.locator("span.io-link__label")).toHaveText("условията за ползване");

  // The expected colour is whatever --io-context-link-default resolves to, read through a probe so the browser
  // does the colour conversion.
  const { actual, expected } = await page.evaluate(() => {
    const a = document.querySelector("a.io-link") as HTMLElement;
    const probe = document.createElement("span");
    probe.style.color = "var(--io-context-link-default)";
    document.body.append(probe);
    const expected = getComputedStyle(probe).color;
    probe.remove();
    return { actual: getComputedStyle(a).color, expected };
  });
  expect(expected).not.toBe("");
  expect(actual).toBe(expected);

  await expect(link).not.toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS("outline-style", "solid");
  const ring = await link.evaluate((el) => {
    const s = getComputedStyle(el);
    return { width: s.outlineWidth, color: s.outlineColor, shadow: s.boxShadow };
  });
  expect(ring.width).toBe("2px");
  expect(ring.color).not.toBe("rgba(0, 0, 0, 0)");
  expect(ring.shadow).not.toBe("none");
});

test("Tailwind default colours do not exist; iodisUI utilities do", async ({ page }) => {
  await page.goto("/");
  const css = await page.evaluate(async () => {
    const hrefs = [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => (l as HTMLLinkElement).href);
    return (await Promise.all(hrefs.map((h) => fetch(h).then((r) => r.text())))).join("\n");
  });
  expect(css).not.toMatch(/\.bg-blue-500/);
  expect(css).toMatch(/\.p-layout-md/);
});
