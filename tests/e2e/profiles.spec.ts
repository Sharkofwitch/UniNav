import { test, expect } from "@playwright/test";
import { evidence } from "./evidence";
test.use({ locale: "de-DE", reducedMotion: "reduce" });
for (const width of [390, 820, 1440])
  for (const colorScheme of ["light", "dark"] as const) {
    test(`Routing profiles ${width} ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/route?demo&from=bus&to=O2.267&profile=relaxed");
      const group = page.getByRole("group", { name: "Routenprofil" });
      const selected = group.locator("[aria-pressed=true]");
      await expect(selected).toHaveText("Gemütlich");
      await expect(page.locator("ol")).toContainText("Aufzug");
      await expect(page.locator(".route-criterion")).toHaveText("Gemütlich");
      await group.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await expect(group).toBeInViewport({ ratio: 1 });
      await page.screenshot({
        path: evidence(`profiles/${width}-${colorScheme}`),
      });
      await page.getByText("Teilen · QR").click();
      await expect(page.locator(".poster small")).toContainText(
        "profile=relaxed",
      );
      await page.keyboard.press("Escape");
      await page.locator(".route-choices button").nth(1).click();
      await expect(page.locator(".route-criterion")).toHaveText(
        "Route 2 · Alternative",
      );
      await expect(page.locator("ol")).toContainText("Treppe");
      for (const name of [
        "Kürzeste",
        "Einfachste",
        "Überdacht",
        "Barrierefrei",
        "Schnellste",
      ]) {
        await group.getByRole("button", { name }).click();
        await expect(selected).toHaveText(name);
        await expect(page.locator("ol")).toContainText(
          name === "Barrierefrei" || name === "Einfachste"
            ? "Aufzug"
            : "Treppe",
        );
      }
    });
  }
