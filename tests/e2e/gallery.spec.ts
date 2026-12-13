import { test, expect } from "@playwright/test";
import { evidence } from "./evidence";
for (const width of [390, 820, 1440])
  for (const colorScheme of ["light", "dark"] as const) {
    test(`gallery ${width} ${colorScheme}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (["warning", "error"].includes(m.type())) errors.push(m.text());
      });
      page.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url());
      });
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/dev/ui");
      if (width < 700)
        await page.getByRole("button", { name: /Ansicht/ }).click();
      await page.getByText("Merken", { exact: true }).click();
      await expect(page.getByText("Gemerkt")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: evidence(`gallery/${width}-${colorScheme}`),
      });
      await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
      expect(errors).toEqual([]);
    });
  }
