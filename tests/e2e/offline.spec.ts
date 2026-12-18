import { test, expect } from "@playwright/test";
import sharp from "sharp";
import jsQR from "jsqr";
test.use({ locale: "de-DE" });
for (const width of [390, 1440])
  for (const colorScheme of ["light", "dark"] as const) {
    test(`S5 S6 ${width} ${colorScheme}`, async ({
      page,
      context,
      browser,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/app");
      await expect(page.getByText("Offline verfügbar")).toBeAttached({
        timeout: 15000,
      });
      await page.evaluate(() => navigator.serviceWorker.ready);
      await context.setOffline(true);
      await page.reload();
      await expect(page.locator(".maplabel").first()).toBeAttached();
      await page.getByText(/Indoor-Navigation als Demo/).click();
      const box = page.getByRole("searchbox");
      await box.fill("O 2.267");
      await box.press("Enter");
      await page.getByText("Teilen · QR").click();
      await page.emulateMedia({ media: "print", colorScheme });
      const poster = page.locator(".poster");
      await expect(poster.getByText("Demo · O2.267")).toBeVisible();
      await expect(page.getByRole("searchbox")).toBeHidden();
      const { data, info } = await sharp(await poster.screenshot())
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const link = jsQR(
        new Uint8ClampedArray(data),
        info.width,
        info.height,
      )?.data;
      expect(link).toBe(new URL("/r/O2.267?demo", page.url()).href);
      const recipient = await browser.newPage({
        locale: "de-DE",
        permissions: [],
        colorScheme,
        viewport: { width, height: 844 },
      });
      try {
        await recipient.goto(link!);
        await expect(
          recipient.getByRole("heading", { name: "O2.267" }),
        ).toBeVisible();
        await expect(recipient.locator(".demo").first()).toBeVisible();
      } finally {
        await recipient.close();
      }
      await page.emulateMedia({ media: "screen", colorScheme });
      await page.goto(link!);
      await expect(page.getByRole("heading", { name: "O2.267" })).toBeVisible();
      await page.getByRole("button", { name: "Route", exact: true }).click();
      await page.getByRole("button", { name: "Barrierefrei" }).click();
      await expect(page.getByText(/Aufzug bis Etage 2/)).toBeVisible();
      await expect(page.locator(".maplabel").first()).toBeAttached();
      expect(errors).toEqual([]);
    });
  }
