import { test, expect } from "@playwright/test";

test.skip(
  process.env.UNINAV_BASELINE !== "e014e63",
  "Einmalige Aufnahme der Ausgangsversion",
);
test.use({ locale: "de-DE" });
for (const width of [390, 820, 1440])
  for (const colorScheme of ["light", "dark"] as const) {
    test(`Datenabruf ${width} ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      let release!: () => void;
      const loading = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route("**/api/campus", async (route) => {
        await loading;
        await route.fulfill({ status: 503, body: "" });
      });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(
        page.getByText(/Karte und Suche werden geladen/),
      ).toBeVisible();
      await page.screenshot({
        path: `docs/quality/before/loading/${width}-${colorScheme}.png`,
      });
      release();
      await expect(page.getByText(/Campusdaten nicht verfügbar/)).toBeVisible();
      await page.screenshot({
        path: `docs/quality/before/error/${width}-${colorScheme}.png`,
      });
    });
    test(`Forensik ${width} ${colorScheme}`, async ({ page, context }) => {
      test.setTimeout(120000);
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      async function shot(name: string, fullPage = false) {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: `docs/quality/before/${name}/${width}-${colorScheme}.png`,
          animations: "disabled",
          fullPage,
        });
      }
      await page.goto("/");
      await expect(page.getByText("Offline verfügbar")).toBeAttached({
        timeout: 15000,
      });
      await shot("start");
      const box = page.getByRole("searchbox");
      await box.fill("Uni");
      await expect(page.locator(".result").first()).toBeVisible();
      await shot("search");
      await box.fill("xxxxxx");
      await expect(page.getByText(/Keine Treffer/)).toBeAttached();
      await shot("empty");
      await box.fill("Audimax");
      await box.press("Enter");
      await expect(page.locator(".maplabel").first()).toBeAttached();
      await shot("building");
      await page.getByText("3D", { exact: true }).click();
      await expect(page.getByText("2D", { exact: true })).toBeVisible();
      await page.waitForLoadState("networkidle");
      await shot("tilt");
      await page.goto("/r/O2.267?demo");
      await expect(page.locator(".maplabel").first()).toBeAttached();
      await shot("room");
      await page.getByText("Teilen · QR").click();
      await page.locator(".poster img").scrollIntoViewIfNeeded();
      await shot("qr");
      await page.emulateMedia({ media: "print", colorScheme });
      await shot("print");
      await page.emulateMedia({ media: "screen", colorScheme });
      await page.getByText(/360° ·/).click();
      await expect(page.locator(".jump")).toBeVisible({ timeout: 12000 });
      await shot("tour");
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Route", exact: true }).click();
      await page.getByText("Barrierefrei", { exact: true }).click();
      await shot("route");
      await page.getByText("Starten", { exact: true }).click();
      await shot("guidance");
      await context.setOffline(true);
      await page.goto("/r/FALSCH?demo");
      await expect(page.getByText(/Ziel nicht gefunden/)).toBeAttached();
      await page
        .getByText(/Offline · gespeicherter Stand/)
        .scrollIntoViewIfNeeded();
      await shot("offline");
      await context.setOffline(false);
      for (const [path, name] of [
        ["/info", "info"],
        ["/dev/ui", "gallery"],
        ["/nicht-vorhanden", "404"],
        ["/admin", "login"],
      ]) {
        await page.goto(path);
        await shot(name, true);
      }
      await page.getByLabel("Benutzername").fill("admin");
      await page
        .getByLabel("Passwort")
        .fill(process.env.UNINAV_TEST_KEY + "admin");
      await page.getByText("Anmelden").click();
      for (const tab of ["Orte", "Karte", "Rundumblick", "Daten", "Verlauf"]) {
        await page.getByRole("button", { name: tab, exact: true }).click();
        await shot(`admin-${tab}`, true);
      }
    });
  }
