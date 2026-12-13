import { test, expect } from "@playwright/test";
test.use({ locale: "de-DE" });
for (const width of [390, 1440])
  for (const colorScheme of ["light", "dark"] as const) {
    test(`S8 ${width} ${colorScheme}`, async ({ page, context }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      await context.grantPermissions(["geolocation"]);
      await context.setGeolocation({
        latitude: 51.708,
        longitude: 8.771,
        accuracy: 500,
      });
      await page.goto("/r/NICHT-VORHANDEN");
      await expect(page.getByText(/Ziel nicht gefunden/)).toBeVisible();
      await page.getByLabel("Mein Standort").click();
      await expect(page.getByText(/zu ungenau/)).toBeVisible();
      await page.getByRole("searchbox").fill("xxxxxxxxxxxx");
      await expect(page.getByText(/Keine Treffer/)).toBeVisible();
      await page.getByRole("searchbox").fill("Audimax");
      await page.getByRole("searchbox").press("Enter");
      await expect(page.getByText(/noch keinen Rundumblick/)).toBeVisible();
      await page.getByRole("button", { name: "Route", exact: true }).click();
      await page
        .getByRole("combobox", { name: "Start", exact: true })
        .selectOption({ label: "O" });
      await page.getByRole("button", { name: "Barrierefrei" }).click();
      await expect(page.getByText(/Keine stufenlose Route/)).toBeVisible();
    });
  }
