import { test, expect } from "@playwright/test";
import { evidence } from "./evidence";
test.use({ locale: "de-DE" });
test("shared variant selects the lift before guidance", async ({ page }) => {
  await page.goto("/route?demo&from=bus&to=O2.267&profile=standard&variant=1");
  await expect(
    page.locator(".route-choices [aria-pressed=true]"),
  ).toContainText("Aufzug");
  await expect(page.getByText(/Aufzug bis Etage 2/)).toBeVisible();
  await page.getByRole("button", { name: "Barrierefrei" }).click();
  await page.getByRole("button", { name: "Schnellste" }).click();
  await expect(page.getByText(/Treppe bis Etage 2/)).toBeVisible();
});
for (const width of [390, 820, 1440])
  for (const colorScheme of ["light", "dark"] as const) {
    test(`S2 S3 ${width} ${colorScheme}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/r/O2.267?demo");
      await page.getByRole("button", { name: "Route", exact: true }).click();
      await expect(page.getByText(/Treppe bis Etage 2/)).toBeVisible();
      const compare = page.getByRole("group", { name: "Routenvergleich" });
      await expect(compare.getByRole("button")).toHaveCount(2);
      await page.waitForLoadState("networkidle");
      await page.screenshot({
        path: evidence(`compare/${width}-${colorScheme}`),
      });
      if (width === 390) {
        // The lift corridor on the published demo floor, west of the junction.
        await page.mouse.click(86, 306);
        await expect(
          compare.getByRole("button", { name: /Aufzug/ }),
        ).toHaveAttribute("aria-pressed", "true");
      } else await compare.getByRole("button", { name: /Aufzug/ }).click();
      await expect(page.getByText(/Aufzug bis Etage 2/)).toBeVisible();
      await compare.getByRole("button", { name: /Treppe/ }).click();
      await expect(page.getByText(/Treppe bis Etage 2/)).toBeVisible();
      await page.getByRole("button", { name: "Barrierefrei" }).click();
      await page.locator(".sheet .scroll").evaluate((el) => el.scrollTo(0, 0));
      await expect(page.locator(".maplabel.selected")).toBeInViewport();
      await page.waitForLoadState("networkidle");
      await page.screenshot({
        path: evidence(`itinerary/${width}-${colorScheme}`),
      });
      await expect(page.getByText(/Aufzug bis Etage 2/)).toBeVisible();
      await expect(compare).toHaveCount(0);
      await expect(page.locator(".transition-node")).toHaveAttribute(
        "aria-label",
        /Aufzug.*→ 2/,
      );
      await expect(page.getByText(/Treppe/)).toHaveCount(0);
      await expect(page.getByText(/Zum Eingang/)).toBeVisible();
      await expect(page.getByText(/min ·/)).toBeVisible();
      await page.getByRole("button", { name: "Starten" }).click();
      const guide = page.getByRole("region", { name: "Wegführung" });
      await expect(guide.getByText(/Ankunft \d\d:\d\d/)).toBeVisible();
      await guide.getByText("Schritt zentrieren").click();
      await expect(guide.getByText(/^Danach:/)).toBeInViewport();
      await expect(
        guide.getByRole("button", { name: "Beenden" }),
      ).toBeInViewport({ ratio: 1 });
      await expect(page.locator(".maplabel").first()).toBeAttached();
      await page.screenshot({
        path: evidence(`routes/${width}-${colorScheme}`),
      });
      await guide.getByRole("button", { name: "Weiter" }).click();
      await expect(guide.getByText(/2 \//)).toBeVisible();
      if (width === 390) {
        const more = guide.getByRole("button", { name: "Weiter" });
        for (let i = 0; i < 6; i++) await more.click();
        await expect(guide.getByText(/Etage 2 · 8/)).toBeVisible();
        await expect(more).toHaveCount(0);
      }
      await guide.getByRole("button", { name: "Beenden" }).click();
      await expect(page.getByRole("heading", { name: "O2.267" })).toBeVisible();
      expect(errors).toEqual([]);
    });
  }
