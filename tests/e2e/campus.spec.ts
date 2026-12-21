import { test, expect } from "@playwright/test";
import { evidence } from "./evidence";
test.use({ locale: "de-DE", permissions: [] });
test.describe("delayed detail data", () => {
  // Intercept the request directly instead of serving cached context.json.
  test.use({ serviceWorkers: "block" });
  test("LK-012 · restore overview after opening an outdoor place", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/app");
    await page.getByLabel("Zoom +", { exact: true }).click();
    await page.mouse.move(150, 300);
    await page.mouse.down();
    await page.mouse.move(193, 327, { steps: 10 });
    await page.mouse.up();
    const frame = () =>
      page
        .locator(".overview")
        .evaluate((el) => [
          el.style.backgroundPosition,
          el.style.backgroundSize,
        ]);
    const before = await frame();
    let release!: () => void;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/context.json", async (route) => {
      await pending;
      await route.continue();
    });
    await page.getByRole("searchbox").fill("Audimax");
    await page.keyboard.press("Enter");
    await expect(page.locator("#place-title")).toHaveText("Audimax");
    try {
      await expect(page.locator(".map-loading")).toBeVisible();
      expect(
        await page
          .locator(".map-loading")
          .evaluate((el) => [
            el.style.backgroundPosition,
            el.style.backgroundSize,
          ]),
      ).toEqual(before);
    } finally {
      release();
    }
    await expect(page.locator(".maplibregl-canvas")).toBeVisible();
    await expect(page.locator(".map-loading")).toHaveCount(0);
    await page
      .getByRole("region", { name: "Audimax" })
      .getByRole("button", { name: "Schließen", exact: true })
      .click();
    await expect(page.locator(".overview")).toBeVisible();
    expect(await frame()).toEqual(before);
  });
});
for (const width of [390, 820, 1440])
  for (const colorScheme of ["light", "dark"] as const) {
    test(`Campus ${width} ${colorScheme}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (
          m.type() === "warning" &&
          m.text().includes("GL Driver Message") &&
          m.text().includes("GPU stall due to ReadPixels")
        ) {
          test.info().annotations.push({ type: "GPU", description: m.text() });
          return;
        }
        if (["warning", "error"].includes(m.type())) errors.push(m.text());
      });
      page.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url());
      });
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/app");
      await expect(page.locator(".maplabel").first()).toBeAttached();
      await page.locator(".overview").evaluate(async (map) => {
        const image = new Image();
        image.src = getComputedStyle(map).backgroundImage.slice(5, -2);
        await image.decode();
        await document.fonts.ready;
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
      });
      await page.screenshot({ path: evidence(`map/${width}-${colorScheme}`) });
      if (width === 390 && colorScheme === "light") {
        await page.mouse.move(150, 300);
        await page.mouse.down();
        const before = Date.now();
        await page.mouse.move(230, 320, { steps: 30 });
        await page.mouse.up();
        await expect(
          page.getByRole("heading", { name: "Universität Paderborn" }),
        ).toBeVisible();
        console.log(
          "Chromium input events/s during pan",
          30000 / (Date.now() - before),
        );
      }
      await page.getByLabel("Mein Standort").click();
      await expect(page.getByText(/Standort nicht verfügbar/)).toBeVisible();
      await page.getByText(/Indoor-Navigation als Demo/).click();
      await page.getByRole("searchbox").fill("o2 267");
      await page.locator(".result").first().click();
      await expect(page.getByRole("heading", { name: "O2.267" })).toBeVisible();
      await expect(page.getByText(/Etage 2 · Gebäude O/)).toBeVisible();
      await page.getByText("3D", { exact: true }).click();
      await page.getByRole("button", { name: "EG", exact: true }).click();
      await expect(page.locator(".result").first()).toContainText("O0.");
      expect(errors).toEqual([]);
    });
  }
