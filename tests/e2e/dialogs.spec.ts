import { test, expect } from "@playwright/test";
import axe from "axe-core";
import { evidence } from "./evidence";
test.use({ locale: "de-DE", bypassCSP: true });
for (const width of [390, 820, 1440])
  for (const colorScheme of ["light", "dark"] as const) {
    test(`S12/S15 · dialogs ${width} ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto("/app");
      await page.addScriptTag({ content: axe.source });
      for (const name of ["Einstellungen", "Live-Standort", "Kartenansicht"]) {
        await page.getByRole("button", { name, exact: true }).click();
        const dialog = page.getByRole("dialog", { name, exact: true });
        await expect(dialog).toBeVisible();
        if (name === "Live-Standort") {
          await dialog.getByText("Gruppe erstellen").click();
          await expect(dialog.getByLabel("Anzeigename")).toBeVisible();
        }
        await page.keyboard.press("Tab");
        expect(
          await dialog.evaluate((el) => el.contains(document.activeElement)),
        ).toBe(true);
        expect(
          await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
        ).toBeLessThanOrEqual(1);
        if (width === 390)
          expect(
            await page.evaluate(async () =>
              (await window.axe.run()).violations
                .filter(
                  (v) => v.impact === "serious" || v.impact === "critical",
                )
                .map((v) => [v.id, v.nodes[0].html.slice(0, 120)]),
            ),
          ).toEqual([]);
        await page.screenshot({
          path: evidence(`dialogs/${name}-${width}-${colorScheme}`),
        });
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
      }
    });
  }
