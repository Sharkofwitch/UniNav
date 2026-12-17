import { test, expect } from "@playwright/test";
import { evidence } from "./evidence";
test.use({ locale: "de-DE", reducedMotion: "reduce" });

for (const width of [390, 820, 1440])
  for (const colorScheme of ["light", "dark"] as const) {
    test(`Entdecken ${width} ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/app");
      const search = page.getByRole("searchbox");
      await search.focus();
      const capture = async (name: string) =>
        page.screenshot({
          path: evidence(`discover/${name}-${width}-${colorScheme}`),
        });
      await expect(page.locator(".tiles button").first()).toBeInViewport({
        ratio: 1,
      });
      await page.evaluate(() => document.fonts.ready);
      await capture("tiles");
      await page.getByRole("button", { name: "Alle", exact: true }).click();
      await expect(page.locator(".tiles button").last()).toBeInViewport({
        ratio: 1,
      });
      await page
        .locator(".discover")
        .getByRole("button", { name: "Gebäude", exact: true })
        .click();
      await expect(search).toHaveValue("Gebäude");
      const rows = page.locator(".search-group button");
      expect(await rows.count()).toBeGreaterThan(40);
      await expect(
        page.locator(".search-group .place-glyph:not(.building)"),
      ).toHaveCount(0);
      await search.fill("xxxxxxyyyyyyy");
      await search.press("ArrowDown");
      await search.press("ArrowUp");
      await search.press("Enter");
      await expect(
        page.getByRole("heading", { name: "Keine Treffer" }),
      ).toBeVisible();
      await search.fill("a");
      await search.press("ArrowDown");
      const preview = page.locator(".search-group .place-preview");
      await expect(rows.nth(1).locator(".place-preview")).toHaveCount(1);
      await expect(preview).toHaveCSS(
        "background-image",
        new RegExp(`overview-${colorScheme}`),
      );
      await capture("preview");
      await search.press("Enter");
      await expect(
        page.getByRole("heading", { name: "Audimax" }),
      ).toBeVisible();
      await page.getByRole("button", { name: "Merken", exact: true }).click();
      await search.fill("ME");
      await search.press("Enter");
      await expect(
        page.getByRole("heading", { name: "ME", exact: true }),
      ).toBeVisible();
      await page.reload();
      if (width === 390) await page.locator(".handle").click();
      await expect(page.locator(".personal .result").first()).toBeInViewport({
        ratio: 1,
      });
      await expect(page.locator(".personal")).toHaveCount(2);
      await capture("personal");
      await page.getByRole("button", { name: "Löschen", exact: true }).click();
      await expect(page.locator(".personal")).toHaveCount(1);
      await page.locator(".personal .result").click();
      await expect(
        page.getByRole("button", { name: "Gemerkt" }),
      ).toHaveAttribute("aria-pressed", "true");
    });
  }
