import { test, expect } from "@playwright/test";
import { evidence } from "./evidence";
test.use({ locale: "de-DE" });
for (const width of [390, 820, 1440])
  for (const colorScheme of ["light", "dark"] as const) {
    test(`S2 S3 ${width} ${colorScheme}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/r/O2.267?demo");
      await page.getByRole("button", { name: "Route", exact: true }).click();
      await expect(page.getByText(/Treppe bis Etage 2/)).toBeVisible();
      await page.getByRole("button", { name: "Barrierefrei" }).click();
      await expect(page.getByText(/Aufzug bis Etage 2/)).toBeVisible();
      await expect(page.getByText(/Treppe/)).toHaveCount(0);
      await expect(page.getByText(/Zum Eingang/)).toBeVisible();
      await expect(page.getByText(/min ·/)).toBeVisible();
      await page.getByRole("button", { name: "Starten" }).click();
      await expect(page.locator(".maplabel").first()).toBeAttached();
      await page.screenshot({
        path: evidence(`routes/${width}-${colorScheme}`),
      });
      expect(errors).toEqual([]);
    });
  }
