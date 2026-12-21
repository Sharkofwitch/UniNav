import { test, expect } from "@playwright/test";
test.use({ locale: "de-DE" });
test("S15 · migrate, export, reject invalid import and confirm before persistence", async ({
  page,
}) => {
  await page.goto("/?lang=de");
  await page.evaluate(() => {
    localStorage.setItem(
      "map:v1:true",
      JSON.stringify([JSON.stringify({ inside: 4 })]),
    );
    localStorage.setItem(
      "uninav:avoid:v1:simulation",
      JSON.stringify([{ target: "stairs", expires: null }]),
    );
    localStorage.setItem(
      "simulation-favorites",
      JSON.stringify(["O2.267", "missing", "O2.267"]),
    );
  });
  await page.goto("/app?demo");
  await page.getByText("Einstellungen").click();
  const dialog = page.locator(".personal-settings");
  const accent = dialog.getByLabel("Akzent");
  await accent.selectOption("green");
  await dialog.getByText("Daten und Teilen").click();
  const pending = page.waitForEvent("download");
  await dialog.getByText("JSON exportieren").click();
  const path = await (await pending).path();
  await accent.selectOption("purple");
  const input = dialog.getByLabel("JSON importieren");
  const stored = () =>
    page.evaluate(() => localStorage.getItem("uninav:personal:simulation"));
  const before = await stored();
  await input.setInputFiles(path);
  const replace = dialog.getByText(/Entwurf ersetzen: 1 Favoriten/);
  await expect(replace).toBeVisible();
  await expect(replace).toContainText("1 Wegsperren");
  await input.setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(dialog.getByRole("alert")).toBeVisible();
  await expect(replace).toHaveCount(0);
  await expect(accent).toHaveValue("purple");
  await input.setInputFiles(path);
  await replace.click();
  await expect(accent).toHaveValue("green");
  expect(await stored()).toBe(before);
  await dialog.getByText("Speichern").click();
  expect(JSON.parse((await stored())!)).toMatchObject({
    accent: "green",
    favorites: ["O2.267"],
    map: { inside: 4 },
    avoid: [{ target: "stairs", expires: null }],
  });
  await page.evaluate(() => {
    localStorage.removeItem("map:v1:true");
    localStorage.removeItem("uninav:avoid:v1:simulation");
  });
  await page.goto("/route?demo&from=bus&to=O2.267");
  await expect(page.locator("ol")).toContainText("Aufzug");
  await page.getByRole("button", { name: "Kartenansicht" }).click();
  await expect(page.getByRole("slider", { name: /Innenkontur/ })).toHaveValue(
    "4",
  );
});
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
