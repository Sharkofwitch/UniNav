import { test, expect } from "@playwright/test";
import { evidence } from "./evidence";

test.use({ locale: "de-DE" });
for (const width of [390, 820, 1440])
  for (const colorScheme of ["light", "dark"] as const) {
    test(`Ortskarte und Teilen ${width} ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/r/O2.267?demo");
      const room = page.getByRole("region", { name: "O2.267" });
      await expect(
        room.getByRole("button", { name: "Route", exact: true }),
      ).toBeInViewport({ ratio: 1 });
      await expect(
        room.getByRole("button", { name: "360° · Umsehen" }),
      ).toBeInViewport({ ratio: 1 });
      await expect(room.getByText("24 Plätze")).toBeAttached();
      await expect(page.locator(".maplabel.selected")).toBeVisible();
      await room
        .locator("img")
        .evaluate((img: HTMLImageElement) => img.decode());
      await expect(page.locator(".maplabel.selected")).toBeInViewport({
        ratio: 1,
      });
      await page.waitForLoadState("networkidle");
      const shot = async (name: string) =>
        page.screenshot({
          path: evidence(`places/${name}-${width}-${colorScheme}`),
          animations: "disabled",
        });
      await shot("room");
      await room.getByRole("button", { name: "Merken" }).click();
      await expect(
        room.getByRole("button", { name: "Gemerkt" }),
      ).toHaveAttribute("aria-pressed", "true");
      const trigger = room.getByRole("button", { name: "Teilen · QR" });
      await trigger.click();
      const modal = page.getByRole("dialog", { name: "Teilen" });
      await expect(
        modal.getByText(new URL("/r/O2.267?demo", page.url()).href),
      ).toBeInViewport({ ratio: 1 });
      await expect(modal.getByRole("img")).toBeInViewport({ ratio: 1 });
      await shot("share");
      if (width === 390 && colorScheme === "light") {
        await page.pdf({
          path: "test-results/room.pdf",
          format: "A4",
          printBackground: true,
        });
        await page.evaluate(() =>
          Object.defineProperty(navigator, "clipboard", { value: undefined }),
        );
        await modal.getByRole("button", { name: "Link kopieren" }).click();
        await expect(modal.getByRole("status")).toContainText(
          "Adresse markiert",
        );
        expect(await page.evaluate(() => getSelection()?.toString())).toBe(
          page.url(),
        );
      }
      await page.keyboard.press("Escape");
      await expect(modal).toBeHidden();
      await expect(trigger).toBeFocused();
      await room
        .getByRole("combobox", { name: "Etage wechseln" })
        .selectOption("O0");
      await expect(page.locator(".result").first()).toContainText("O0.");
      await page.getByRole("button", { name: /Fiktive Karte/ }).click();
      await expect(page.locator(".overview")).toBeVisible();
      await expect(page.locator(".demo-exit")).toHaveCount(0);
      await page.goto("/b/w30381509");
      await expect(
        page.getByRole("heading", { name: "Audimax" }),
      ).toBeVisible();
      await expect(page.getByText(/noch keinen Rundumblick/)).toBeAttached();
      await expect(page.getByRole("button", { name: "Umsehen" })).toHaveCount(
        0,
      );
      await expect(page.locator(".maplabel.selected")).toBeVisible();
      await page.waitForLoadState("networkidle");
      await shot("building");
    });
  }

for (const locale of ["de-DE", "en-US"])
  test.describe(locale, () => {
    test.use({ locale, serviceWorkers: "block" });
    for (const width of [390, 820, 1440])
      for (const colorScheme of ["light", "dark"] as const)
        test(`Fehler, Wiederholung und leere Suche ${width} ${colorScheme}`, async ({
          page,
        }) => {
          const en = locale === "en-US";
          await page.setViewportSize({ width, height: 844 });
          await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
          const shot = async (name: string) =>
            page.screenshot({
              path: evidence(
                `states/${locale}-${name}-${width}-${colorScheme}`,
              ),
              animations: "disabled",
            });
          await page.goto("/missing-page");
          await expect(
            page.getByRole("heading", {
              name: en ? "Page not found" : "Seite nicht gefunden",
            }),
          ).toBeVisible();
          await page.keyboard.press("Tab");
          await expect(page.getByRole("link")).toBeFocused();
          await shot("404");
          let release!: () => void;
          const pending = new Promise<void>((resolve) => {
            release = resolve;
          });
          await page.route(
            "**/api/campus",
            async (r) => {
              await pending;
              await r.fulfill({ status: 503, body: "" });
            },
            { times: 1 },
          );
          await page
            .getByRole("link", {
              name: en ? "Open campus map" : "Campuskarte öffnen",
            })
            .click();
          await expect(page.getByRole("status")).toContainText(
            en ? "Loading map" : "Karte und Suche",
          );
          await shot("loading");
          release();
          await expect(
            page.getByRole("heading", {
              name: en ? "Campus unavailable" : "Campusdaten nicht verfügbar",
            }),
          ).toBeVisible();
          await shot("503");
          await page
            .getByRole("button", { name: en ? "Retry" : "Erneut versuchen" })
            .click();
          const search = page.getByRole("searchbox");
          await search.fill("xxxxxxxxxxxxxxxxxx");
          await expect(
            page.getByRole("heading", {
              name: en ? "No matches" : "Keine Treffer",
            }),
          ).toBeInViewport();
          await shot("empty");
          await page
            .getByRole("button", {
              name: en ? "Clear search" : "Suche löschen",
            })
            .click();
          await expect(search).toHaveValue("");
          await expect(search).toBeFocused();
        });
  });
