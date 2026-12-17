import { chromium } from "@playwright/test";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

async function capture() {
  const baseURL = process.env.UNINAV_CAPTURE_URL ?? "http://127.0.0.1:3223";
  await mkdir("public/product", { recursive: true });
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    for (const lang of ["de", "en"]) {
      for (const scene of ["map", "route", "room"]) {
        const page = await browser.newPage({
          baseURL,
          locale: lang,
          viewport: { width: 390, height: 844 },
          deviceScaleFactor: 2,
          colorScheme: scene === "route" ? "dark" : "light",
          reducedMotion: "reduce",
        });
        await page.goto(
          scene === "map"
            ? "/app"
            : scene === "room"
              ? "/r/O2.267?demo"
              : "/route?from=bus&to=O2.267&demo&profile=relaxed",
        );
        if (scene === "map") {
          await page.locator(".layers-button").click();
          await page.getByRole("button", { name: "Hybrid" }).click();
          await page.keyboard.press("Escape");
        }
        await page.locator(".maplibregl-canvas").waitFor();
        await page.locator(".maplabel").first().waitFor({ state: "attached" });
        if (scene === "route") await page.locator(".route-choices").waitFor();
        if (scene === "room") await page.locator("#place-title").waitFor();
        await page.evaluate(() => document.fonts.ready);
        await page.waitForLoadState("networkidle");
        await sharp(await page.screenshot({ animations: "disabled" }))
          .resize(scene === "map" ? 450 : 660)
          .webp({ quality: scene === "map" ? 76 : 86 })
          .toFile(`public/product/${scene}-${lang}.webp`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
void capture();
