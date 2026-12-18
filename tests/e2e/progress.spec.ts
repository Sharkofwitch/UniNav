import { test, expect } from "@playwright/test";
test.use({ locale: "de-DE" });
test("outdoor fixes require repeated deviation and finish releases watch", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let callback: PositionCallback | undefined;
    let stamp = Date.now() - 4000;
    Object.defineProperty(navigator, "geolocation", {
      value: {
        watchPosition(fn: PositionCallback) {
          callback = fn;
          document.body.dataset.watching = "yes";
          return 7;
        },
        clearWatch() {
          callback = undefined;
          document.body.dataset.watching = "no";
        },
      },
    });
    window.addEventListener("fix", (event) => {
      const [longitude, latitude, accuracy] = (event as CustomEvent).detail;
      callback?.({
        timestamp: ++stamp,
        coords: { longitude, latitude, accuracy },
      } as GeolocationPosition);
    });
  });
  const fix = (x: number, y: number, accuracy = 4) =>
    page.evaluate(
      (detail) => {
        window.dispatchEvent(new CustomEvent("fix", { detail }));
      },
      [x, y, accuracy],
    );
  await page.goto("/route?to=w64748318");
  await page.getByText("Standort folgen").click();
  await expect(page.locator("body")).toHaveAttribute("data-watching", "yes");
  await fix(8.7721158, 51.7070786);
  await page.getByText("Starten", { exact: true }).click();
  await fix(8.7721427, 51.709674);
  await expect(page.getByText(/Abweichung wird geprüft/)).toBeVisible();
  await fix(8.7721158, 51.7070786);
  await expect(page.getByText(/Abweichung wird geprüft/)).toHaveCount(0);
  for (let i = 0; i < 3; i++) await fix(8.7721427, 51.709674);
  await expect(page.locator(".guidance")).toContainText("neu berechnet");
  await fix(8.7696785, 51.7070747, 40);
  await expect(page.locator(".guidance")).toContainText("zu ungenau");
  await expect(page.locator("body")).toHaveAttribute("data-watching", "yes");
  await fix(8.7696785, 51.7070747);
  await expect(page.locator(".guidance")).toContainText("Ziel erreicht");
  await expect(page.locator("body")).toHaveAttribute("data-watching", "no");
  await page.getByText("Beenden", { exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute("data-watching", "no");
});
