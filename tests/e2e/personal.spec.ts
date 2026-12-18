import { test, expect } from "@playwright/test";
test.use({ locale: "de-DE" });
test("S15 · saved home, private notes and appearance-only import", async ({
  page,
}) => {
  await page.goto("/r/O2.267?demo");
  await page.getByText("Notiz & Sammlung").click();
  const dialog = page.locator(".personal-settings");
  await dialog.getByLabel("Sammlung").fill("Winter");
  await dialog.getByLabel("Private Notiz").fill("Privat-872");
  await dialog.getByLabel("Als Zuhause festlegen").check();
  await dialog.getByText("Speichern").click();
  await page.goto("/app?demo");
  await expect(page.getByText("Zuhause · O2.267")).toBeVisible();
  await page.getByText("Einstellungen").click();
  await dialog.getByLabel("Akzent").selectOption("green");
  await dialog.getByLabel("Kompakte Listen").check();
  await dialog.getByLabel("Routenentfernungen").selectOption("ft");
  await dialog.getByText("Sammlungen & Notizen", { exact: false }).click();
  await expect(dialog.getByText(/Privat-872/)).toBeVisible();
  await dialog.getByText("Daten und Teilen").click();
  await dialog.getByText("Teilen · QR").click();
  const link = await dialog.locator(".poster small").innerText();
  expect(link).toContain("#look=");
  expect(link).not.toMatch(/Privat-872|O2.267|Winter/);
  await page.keyboard.press("Escape");
  await dialog.getByText("Speichern").click();
  await page.reload();
  await expect(page.locator("main")).toHaveAttribute("data-accent", "green");
  await expect(page.locator("main")).toHaveAttribute("data-compact", "true");
  await page.goto("/route?demo&from=bus&to=O2.267");
  await expect(page.locator(".route-summary")).toContainText("ft");
});
