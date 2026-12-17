import { test, expect } from "@playwright/test";
import { evidence } from "./evidence";
import axe from "axe-core";
for (const lang of ["de", "en"])
  for (const width of [390, 820, 1440]) {
    test(`S17 · ${width} ${lang}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({
        reducedMotion: lang === "de" ? "reduce" : "no-preference",
        colorScheme: lang === "de" ? "light" : "dark",
      });
      const external: string[] = [];
      page.on("request", (r) => {
        if (new URL(r.url()).hostname !== "127.0.0.1") external.push(r.url());
      });
      await page.goto(`/?lang=${lang}`);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        lang === "en" ? "lecture hall" : "Hörsaal",
      );
      await page.evaluate(async () => {
        await document.fonts.ready;
        for (const img of document.images) {
          img.loading = "eager";
          await img.decode();
        }
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      await page.screenshot({
        path: evidence(`product/${lang}-${width}`),
        fullPage: true,
      });
      expect(external).toEqual([]);
      if (width === 390) {
        await page.evaluate(axe.source);
        expect(
          await page.evaluate(async () =>
            (await window.axe.run()).violations.map((v) => v.id),
          ),
        ).toEqual([]);
      }
      await page
        .getByRole("link", {
          name: lang === "de" ? "Karte öffnen" : "Open map",
        })
        .first()
        .click();
      await expect(page.getByRole("searchbox")).toBeVisible();
      await expect(page).toHaveURL(/\/app$/);
    });
  }
