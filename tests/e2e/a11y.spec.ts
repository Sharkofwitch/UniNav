import { test, expect } from "@playwright/test";
import axe from "axe-core";
declare global {
  interface Window {
    axe: typeof axe;
  }
}
test.use({ bypassCSP: true, locale: "de-DE" });
for (const colorScheme of ["dark", "light"] as const)
  test(`axe ${colorScheme} · 320px and keyboard`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const path of ["/app", "/r/O2.267?demo", "/admin"]) {
      await page.goto(path);
      if (path !== "/admin")
        await expect(page.locator(".maplabel").first()).toBeAttached();
      await page.addScriptTag({ content: axe.source });
      const issues = () =>
        page.evaluate(async () =>
          (await window.axe.run()).violations
            .filter((v) => ["serious", "critical"].includes(v.impact ?? ""))
            .map((v) => [v.id, v.nodes[0].html.slice(0, 120)]),
        );
      expect(await issues()).toEqual([]);
      expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
      if (path === "/app") {
        await page.keyboard.press("Control+k");
        await page.keyboard.type("Audimax");
        await page.keyboard.press("Enter");
        await expect(
          page.getByRole("heading", { name: "Audimax" }),
        ).toBeVisible();
      } else if (path.includes("?demo")) {
        await page.getByRole("button", { name: "Teilen · QR" }).click();
        await expect(page.locator(".poster img")).toBeVisible();
        expect(await issues()).toEqual([]);
        await page.keyboard.press("Escape");
        await page
          .getByRole("button", { name: "Umsehen", exact: true })
          .click();
        await expect(page.locator(".jump")).toBeVisible();
        expect(await issues()).toEqual([]);
        await page.keyboard.press("Escape");
        await expect(
          page.getByRole("button", { name: "Umsehen", exact: true }),
        ).toBeFocused();
        await page.getByRole("button", { name: "Route", exact: true }).click();
        await expect(page.locator(".route-choices")).toBeVisible();
        await page.getByRole("button", { name: /Wege meiden/ }).click();
        await page.getByLabel("Was meiden?").selectOption("stairs");
        await page.getByText("Regel hinzufügen").click();
        await expect(page.locator("ol")).toContainText("Aufzug");
        expect(await issues()).toEqual([]);
      }
    }
  });
