import { test, expect } from "@playwright/test";
import { evidence } from "./evidence";
test.use({ locale: "en-US" });
test("20 viewer cycles", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/r/O2.267?demo");
  const session = await page.context().newCDPSession(page);
  const heaps: number[] = [];
  for (let i = 1; i <= 20; i++) {
    await page.getByText(/360° ·/).click();
    await expect(page.locator(".jump")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(".tour canvas")).toHaveCount(0);
    if (i % 5 === 0) {
      await session.send("HeapProfiler.collectGarbage");
      heaps.push((await session.send("Runtime.getHeapUsage")).usedSize);
    }
  }
  console.log("Heap after GC", heaps);
  expect(heaps[3]).toBeLessThan(heaps[0] * 1.2);
});
for (const width of [390, 820, 1440])
  for (const colorScheme of ["light", "dark"] as const) {
    test(`S4 ${width} ${colorScheme}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => {
        errors.push(e.message);
        console.log(e.stack?.slice(0, 400));
      });
      page.on("console", (m) => {
        if (m.type() === "error") {
          errors.push(m.text());
          console.log(m.text());
        }
      });
      page.on("requestfailed", (r) =>
        console.log(r.url().slice(0, 120), r.failure()),
      );
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/r/O2.267?demo");
      const trigger = page.getByRole("button", { name: "360° · Look around" });
      await trigger.click();
      const jump = page.locator(".jump");
      await expect(jump).toBeVisible({ timeout: 12000 });
      await page
        .locator(".mini button img")
        .first()
        .evaluate((el) => (el as HTMLImageElement).decode());
      await expect(page.locator(".mini button").first()).toBeInViewport({
        ratio: 1,
      });
      const buttons = page.locator(".tour .psv-button:visible");
      await expect(buttons.first()).toBeInViewport({ ratio: 1 });
      for (const button of await buttons.all()) {
        const bounds = (await button.boundingBox())!;
        expect(Math.min(bounds.width, bounds.height)).toBeGreaterThanOrEqual(
          44,
        );
      }
      const cone = page.locator(".mini svg g");
      const before = await cone.getAttribute("transform");
      await page.screenshot({
        path: evidence(`tour/${width}-${colorScheme}`),
        animations: "disabled",
      });
      await jump.click();
      await expect(page.getByText("360° · O", { exact: true })).toBeVisible();
      await expect(jump).toBeVisible();
      const point = before!.split(" rotate")[0];
      await expect
        .poll(
          async () =>
            (await cone.getAttribute("transform"))?.split(" rotate")[0],
        )
        .not.toBe(point);
      const direction = await cone.getAttribute("transform");
      await page.keyboard.down("ArrowRight");
      try {
        await expect
          .poll(() => cone.getAttribute("transform"))
          .not.toBe(direction);
      } finally {
        await page.keyboard.up("ArrowRight");
      }
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(trigger).toBeFocused();
      expect(errors).toEqual([]);
    });
  }
