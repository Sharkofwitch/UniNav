import { test, expect } from "@playwright/test";
import { evidence } from "./evidence";
test.use({ locale: "de-DE", reducedMotion: "reduce" });
test("S10/S11 · ordered waypoint and area conflict", async ({ page }) => {
  await page.goto("/route?demo&from=bus&to=O2.267");
  await page.getByText("Zwischenziel hinzufügen").click();
  await page
    .getByRole("combobox", { name: "Zwischenziel 1", exact: true })
    .selectOption("W");
  await page.getByText("Teilen · QR").click();
  await expect(page.locator(".poster small")).toContainText("via=W");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Wege meiden/ }).click();
  await page.getByLabel("Was meiden?").selectOption("area:W");
  await page.getByText("Regel hinzufügen").click();
  await expect(page.locator(".avoid").getByRole("status")).toContainText(
    "blockieren",
  );
  await page.getByText("Rückgängig").click();
  await expect(page.locator(".route-summary")).toBeVisible();
});
test("offline trip rules stay local and expire on changing the destination", async ({
  page,
  context,
}) => {
  await page.goto("/route?demo&from=bus&to=O2.267");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect(page.locator(".route-choices")).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("button", { name: /Wege meiden/ }).click();
  await page.getByLabel("Was meiden?").selectOption("stairs");
  await page.getByText("Regel hinzufügen").click();
  await expect(page.locator("ol")).toContainText("Aufzug");
  await expect(page.getByText("Teilen · QR")).toHaveCount(0);
  await page
    .getByRole("combobox", { name: "Ziel", exact: true })
    .selectOption("W2.267");
  await expect(page.locator(".route-choices")).toBeVisible();
  await expect(page.locator("ol")).toContainText("Treppe");
  await expect(page.getByText("Teilen · QR")).toBeVisible();
});
for (const width of [390, 820, 1440])
  for (const colorScheme of ["light", "dark"] as const) {
    test(`S11 ${width} ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/route?demo&from=bus&to=O2.267");
      const panel = page.locator(".avoid");
      const target = panel.getByLabel("Was meiden?");
      const add = panel.getByText("Regel hinzufügen");
      const toggle = page.getByRole("button", { name: /Wege meiden/ });
      await expect(page.locator(".route-choices")).toBeVisible();
      await toggle.click();
      await target.selectOption("edge:O0stairs-O2stairs");
      await add.click();
      await expect(
        page.locator("ol").getByText(/Aufzug bis Etage 2/),
      ).toBeVisible();
      await expect(page.locator(".route-choices")).toHaveCount(0);
      await panel.getByText("Rückgängig").click();
      await expect(page.locator(".route-choices")).toBeVisible();
      await page.getByRole("button", { name: "Barrierefrei" }).click();
      await expect(
        page.locator("ol").getByText(/Aufzug bis Etage 2/),
      ).toBeVisible();
      await target.selectOption("lift");
      await panel.getByLabel("Gültigkeit").selectOption("always");
      await add.click();
      const conflict = panel.getByRole("status");
      await expect(conflict).toContainText("blockieren");
      await expect(page.locator(".route-summary")).toHaveCount(0);
      await expect(conflict).toBeInViewport({ ratio: 1 });
      await page.screenshot({
        path: evidence(`avoid/${width}-${colorScheme}`),
      });
      await panel.getByText("Eigene Regeln einmal aussetzen").click();
      await expect(
        page.locator("ol").getByText(/Aufzug bis Etage 2/),
      ).toBeVisible();
      await expect(page.locator("ol")).not.toContainText("Treppe");
      await page.reload();
      await expect(
        page.locator("ol").getByText(/Treppe bis Etage 2/),
      ).toBeVisible();
      await expect(page.locator(".route-choices")).toHaveCount(0);
      await toggle.click();
      const duration = panel.getByLabel("Dauer: Aufzüge");
      await duration.selectOption("day");
      await expect(duration).toHaveValue("day");
      await panel.getByText("Rückgängig").click();
      await expect(duration).toHaveValue("always");
      await panel.getByRole("button", { name: "Entfernen: Aufzüge" }).click();
      await expect(page.locator(".route-choices")).toBeVisible();
    });
  }
