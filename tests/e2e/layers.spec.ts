import { test, expect } from "@playwright/test";
import { evidence } from "./evidence";
test.use({ locale: "de-DE", reducedMotion: "reduce" });
for (const width of [390, 820, 1440])
  for (const colorScheme of ["light", "dark"] as const) {
    test(`S14 ${width} ${colorScheme}`, async ({ page, context }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto("/app");
      const settings = page.getByRole("button", { name: "Kartenansicht" });
      const dialog = page.getByRole("dialog", { name: "Kartenansicht" });
      await settings.click();
      await page.evaluate(() => navigator.serviceWorker.ready);
      const image = page.waitForResponse(
        (r) => r.url().endsWith("/campus-dop.jpg") && r.ok(),
      );
      await dialog.getByText("Luftbild", { exact: true }).click();
      await image;
      await dialog.getByText("Hybrid").click();
      await dialog.getByLabel(/Neigung/).press("End");
      await expect(dialog.getByLabel(/Neigung/)).toHaveValue("60");
      await dialog.getByLabel("Durchsicht").check();
      await dialog.getByRole("slider", { name: /Etagenkontur/ }).press("End");
      await page.keyboard.press("Escape");
      await expect(page.getByText("2D", { exact: true })).toBeVisible();
      await page.getByText("2D", { exact: true }).click();
      await context.setOffline(true);
      await page.reload();
      await expect(page.locator(".maplabel").first()).toBeAttached();
      await expect(page.locator(".credit")).toContainText("Geobasis NRW");
      await page.waitForLoadState("networkidle");
      await page.screenshot({
        path: evidence(`layers/${width}-${colorScheme}`),
      });
      const canvas = page.locator(".maplibregl-canvas");
      await canvas.evaluate((el) => el.setAttribute("data-camera", "original"));
      await page.emulateMedia({
        colorScheme: colorScheme === "dark" ? "light" : "dark",
      });
      await expect(page.locator("[data-night]")).toHaveAttribute(
        "data-night",
        String(colorScheme === "light"),
      );
      await expect(canvas).toHaveAttribute("data-camera", "original");
      await settings.click();
      await expect(
        dialog.getByRole("slider", { name: /Etagenkontur/ }),
      ).toHaveValue("5");
      await expect(
        dialog.getByRole("slider", { name: /Innenkontur/ }),
      ).toHaveValue("2");
      await expect(dialog.getByText("Hybrid")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await dialog.getByText("Zurücksetzen").click();
      await page.keyboard.press("Escape");
      await expect(page.locator(".overview")).toBeVisible();
      await page.goto("/?demo");
      await settings.click();
      await expect(dialog.getByText("Hybrid")).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }
