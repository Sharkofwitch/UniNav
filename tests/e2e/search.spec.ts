import { test, expect } from "@playwright/test";
import { demo } from "../../scripts/demo";
import { indexPlaces } from "../../src/lib/search";
test("20k in browser and keyboard", async ({ page }) => {
  const data = demo();
  const index = indexPlaces([
    ...data.places,
    ...Array.from({ length: 20000 }, (_, i) => ({
      ...data.places[0],
      id: String(i),
      code: "X" + i,
    })),
  ]);
  await page.route("**/api/campus?demo", (route) =>
    route.fulfill({ json: { data, index, revision: 1 } }),
  );
  await page.goto("/?demo");
  const box = page.getByRole("searchbox");
  await box.waitFor();
  await page.keyboard.press("/");
  await expect(box).toBeFocused();
  for (const q of ["O2.267", "o2 267", "O 2.267", "O2.268"]) {
    await box.fill("");
    await page.evaluate(() => {
      document.addEventListener(
        "input",
        () => {
          const start = performance.now();
          const observer = new MutationObserver(() => {
            if (document.querySelector(".result[aria-current]")) {
              performance.measure("uninav:search", { start });
              observer.disconnect();
            }
          });
          observer.observe(document.body, { childList: true, subtree: true });
        },
        { once: true, capture: true },
      );
    });
    await box.fill(q);
    await expect(page.locator(".result").first()).toContainText("O2.267");
    const time = await page.evaluate(
      () => performance.getEntriesByName("uninav:search").at(-1)!.duration,
    );
    console.log(q, time);
    expect(time).toBeLessThanOrEqual(50);
  }
  await box.press("Enter");
  await expect(page.getByRole("heading", { name: "O2.267" })).toBeVisible();
});
