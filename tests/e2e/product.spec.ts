import { test, expect } from "@playwright/test";
import { evidence } from "./evidence";
import axe from "axe-core";
import { gzipSync } from "node:zlib";
test("NFR-16 · mobile initial JS and keyboard navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const sizes: Promise<number>[] = [];
  page.on("response", (response) => {
    if (response.request().resourceType() === "script")
      sizes.push(response.body().then((bytes) => gzipSync(bytes).length));
  });
  await page.goto("/?lang=de", { waitUntil: "networkidle" });
  const bytes = (await Promise.all(sizes)).reduce((a, b) => a + b, 0);
  console.log("Initial JS gzip", bytes);
  expect(bytes).toBeGreaterThan(0);
  expect(bytes).toBeLessThanOrEqual(150000);
  for (const a of await page.locator("nav a").all()) {
    expect(
      await a.evaluate((el) => el.getBoundingClientRect().height),
    ).toBeGreaterThanOrEqual(44);
  }
  await expect(page.locator("footer")).toHaveCSS("color", "rgb(19, 45, 38)");
  await page.evaluate(() => {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if ("interactionId" in entry && entry.interactionId)
          document.body.dataset.slowest = String(
            Math.max(
              Number(document.body.dataset.slowest ?? 0),
              entry.duration,
            ),
          );
      }
    });
    observer.observe({
      type: "event",
      durationThreshold: 16,
    } as PerformanceObserverInit);
  });
  await page.keyboard.press("Tab");
  await expect(page.locator("nav a").first()).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator("nav a").last()).toBeFocused();
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  const worst = await page.locator("body").getAttribute("data-slowest");
  console.log("Tab Event Timing ms", worst ?? "<16");
  expect(Number(worst ?? 16)).toBeLessThanOrEqual(200);
});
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
