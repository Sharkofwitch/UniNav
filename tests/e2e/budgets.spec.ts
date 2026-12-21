import { test, expect } from "@playwright/test";
import { writeFile } from "node:fs/promises";
test("map diagnostic records motion without position or URL", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app?measure=1");
  await page.locator(".overview").waitFor();
  await page.locator(".map-trace button").click();
  await page.mouse.move(110, 320);
  await page.mouse.down();
  for (let i = 0; i < 6; i++)
    await page.mouse.move(i % 2 ? 110 : 260, 320, { steps: 55 });
  await page.mouse.up();
  const href = await page
    .locator(".map-trace a")
    .getAttribute("href", { timeout: 8000 });
  const trace = JSON.parse(decodeURIComponent(href!.split(",")[1]));
  expect(Object.keys(trace).sort()).toEqual([
    "dpr",
    "height",
    "intervals",
    "mode",
    "moves",
    "width",
  ]);
  expect(trace.moves).toBeGreaterThanOrEqual(30);
  expect(
    trace.intervals.reduce((a: number, b: number) => a + b, 0),
  ).toBeGreaterThanOrEqual(5000);
  await writeFile("test-results/map-pan.json", JSON.stringify(trace));
});
for (const [campus, path, count] of [
  ["upb", "/route?from=w461392076&to=w64748318", 4],
  ["demo", "/route?demo&from=bus&to=O2.267", 2],
] as const) {
  test(`NFR-17 · ${campus} first worker including transfer`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.Worker = class extends Worker {
        constructor(url: string | URL, options?: WorkerOptions) {
          const start = performance.now();
          super(url, options);
          this.addEventListener("message", (e) => {
            if (Array.isArray(e.data?.routes)) {
              document.body.dataset.workerMs = String(
                performance.now() - start,
              );
              document.body.dataset.routes = String(e.data.routes.length);
            }
          });
        }
      };
    });
    await page.goto(path);
    await expect(page.locator("body")).toHaveAttribute(
      "data-routes",
      String(count),
    );
    const ms = Number(
      await page.locator("body").getAttribute("data-worker-ms"),
    );
    console.log("Worker", campus, count, ms);
    await writeFile(
      `test-results/worker-${campus}.json`,
      JSON.stringify({ campus, count, ms }),
    );
    expect(ms).toBeGreaterThan(0);
    expect(ms).toBeLessThanOrEqual(400);
  });
}
