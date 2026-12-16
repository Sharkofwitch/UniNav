import { test, expect, type Page } from "@playwright/test";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";

const capture = process.env.UNINAV_GLASS;
const tiers = ["high", "balanced", "simple"];
const scenes = [
  "light",
  "dark",
  "aerial",
  "photo",
  "gradient",
  "white",
  "black",
];
const perf = "docs/quality/perf";

async function open(page: Page) {
  if (!process.env.UNINAV_TRACE)
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "hardwareConcurrency", { value: 8 });
      Object.defineProperty(navigator, "deviceMemory", { value: 8 });
    });
  await page.goto("/dev/glass");
  await expect(page.locator("[data-tier]")).toHaveAttribute(
    "data-tier",
    /balanced|high/,
  );
  await page.evaluate(() => document.fonts.ready);
}
test("Glas: geringe Kernzahl wählt Einfach, manuelle Wahl bleibt möglich", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 }),
  );
  await page.goto("/dev/glass");
  await page.selectOption("#quality", "balanced");
  await expect(page.locator("[data-tier]")).toHaveAttribute(
    "data-tier",
    "balanced",
  );
  await page.selectOption("#quality", "auto");
  await expect(page.locator("[data-tier]")).toHaveAttribute(
    "data-tier",
    "simple",
  );
});
async function scene(page: Page, id: string) {
  await page.selectOption("#scene", id);
  await page.locator("[data-backdrop]").evaluate(async (el) => {
    const url =
      getComputedStyle(el).backgroundImage.match(/^url\("(.+)"\)$/)?.[1];
    if (url) {
      const img = new Image();
      img.src = url;
      await img.decode();
    }
  });
}
function luminance(rgb: ArrayLike<number>, at = 0) {
  const channel = (i: number) => {
    const v = rgb[at + i] / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

for (const width of capture ? [390, 820, 1440] : [820])
  for (const colorScheme of ["light", "dark"] as const)
    test(`Glas Pixelkontrast ${width} ${colorScheme}`, async ({ page }) => {
      test.setTimeout(120000);
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      await open(page);
      let minimum = Infinity;
      for (const tier of tiers) {
        await page.selectOption("#quality", tier);
        await expect(page.locator("[data-tier]")).toHaveAttribute(
          "data-tier",
          tier,
        );
        if (tier === "high")
          await expect(page.locator("feImage")).toHaveCount(3);
        for (const id of scenes) {
          await scene(page, id);
          if (capture) {
            await page.fill("#tint", "52");
            await page.fill("#blur", "16");
            await page.locator("#blur").blur();
            await page.screenshot({
              fullPage: true,
              path: `test-results/${capture}/${width}-${colorScheme}-${tier}-${id}.png`,
            });
          }
          await page.fill("#tint", "4");
          await page.fill("#blur", "0");
          const ink = await page.locator("[data-ink]").evaluateAll((nodes) =>
            nodes.map((el) => {
              const { left, right, top, bottom } = el.getBoundingClientRect();
              return {
                left,
                right,
                top,
                bottom,
                rgb: getComputedStyle(el).color.match(/\d+/g)!.map(Number),
              };
            }),
          );
          expect(ink).toHaveLength(4);
          const shot = await page.screenshot({
            style: "[data-ink]{visibility:hidden!important}",
          });
          const { data, info } = await sharp(shot)
            .raw()
            .toBuffer({ resolveWithObject: true });
          for (const box of ink) {
            const fg = luminance(box.rgb);
            let worst = Infinity;
            for (let y = Math.floor(box.top); y < box.bottom; y++)
              for (let x = Math.floor(box.left); x < box.right; x++) {
                const bg = luminance(
                  data,
                  (y * info.width + x) * info.channels,
                );
                worst = Math.min(
                  worst,
                  (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05),
                );
              }
            expect(worst, `${id} ${tier} ${box.left}`).toBeGreaterThanOrEqual(
              4.5,
            );
            minimum = Math.min(minimum, worst);
          }
        }
      }
      console.log(width, colorScheme, minimum);
    });

test("Glas: Systemeinstellungen und manuelle Wahl", async ({ page }) => {
  await open(page);
  const root = page.locator("[data-tier]");
  await expect(root).toHaveAttribute("data-fps", /^\d+\.\d+$/);
  await page.selectOption("#quality", "high");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(root).toHaveAttribute("data-motion", "off");
  await expect(page.getByRole("button", { name: "Hell" })).toHaveCSS(
    "transition-duration",
    "0s",
  );
  const preview = page.getByRole("region", { name: /Materialvergleich/ });
  await preview.press("ArrowRight");
  await expect(page.locator("[data-backdrop]")).toHaveCSS(
    "transform",
    "matrix(1, 0, 0, 1, 32, 0)",
  );
  await preview.press("Home");
  await expect(page.locator("[data-backdrop]")).toHaveCSS("transform", "none");
  await page.emulateMedia({ contrast: "more" });
  await expect(root).toHaveAttribute("data-tier", "simple");
  await expect(page.locator("feImage")).toHaveCount(0);
  await page.emulateMedia({
    contrast: "no-preference",
    reducedMotion: "no-preference",
  });
  await expect(root).toHaveAttribute("data-tier", "high");
  await page.check("#opaque");
  for (const el of await page.locator("[data-glass]").all()) {
    await expect(el).toHaveCSS("backdrop-filter", "none");
    await expect(el).toHaveCSS("background-color", /^rgb\(/);
  }
});

test("Glas: kein Filter trotz manueller Wahl Hoch", async ({ page }) => {
  await page.addInitScript(() => {
    CSS.supports = () => false;
  });
  await page.goto("/dev/glass");
  await page.getByRole("button", { name: "Dunkel" }).click();
  await expect(page.locator("main")).toHaveAttribute("data-theme", "dark");
  await page.selectOption("#quality", "high");
  await expect(page.locator("[data-tier]")).toHaveAttribute(
    "data-tier",
    "simple",
  );
  await expect(page.locator("[data-glass]").first()).toHaveCSS(
    "backdrop-filter",
    "none",
  );
});

test("Glas: Brechung am Rand, neutrale Mitte", async ({ page }) => {
  await open(page);
  await page.selectOption("#quality", "high");
  await page.fill("#blur", "0");
  await page.fill("#tint", "4");
  await page.locator("[data-backdrop]").evaluate((el) => {
    (el as HTMLElement).style.background =
      "repeating-linear-gradient(45deg,black 0 4px,white 4px 8px)";
  });
  const sample = page.locator('[data-glass="clear"]');
  await expect(sample.locator("feImage")).toHaveCount(1);
  const pixels = async () =>
    sharp(await sample.screenshot())
      .raw()
      .toBuffer({ resolveWithObject: true });
  const { data, info } = await pixels();
  await page.fill("#lens", "0");
  await expect(sample.locator("feImage")).toHaveCount(0);
  const plain = await pixels();
  let rim = 0,
    center = 0;
  for (let y = 32; y < info.height - 32; y++)
    for (let x = 2; x < info.width - 2; x++) {
      const i = (y * info.width + x) * info.channels;
      if (Math.abs(data[i] - plain.data[i]) > 12) {
        if (x < 16 || x >= info.width - 16) rim++;
        else if (x > 24 && x < info.width - 24) center++;
      }
    }
  expect(rim).toBeGreaterThan(100);
  expect(center).toBe(0);
});

for (const [width, tier] of [
  [390, "balanced"],
  [1440, "high"],
] as const)
  test(`Glas Trace ${tier}`, async ({ page, browser }) => {
    test.skip(!process.env.UNINAV_TRACE, "Lokale Messung");
    await page.setViewportSize({ width, height: 844 });
    await open(page);
    await scene(page, "light");
    await page.selectOption("#quality", tier);
    await expect(page.locator("[data-tier]")).toHaveAttribute(
      "data-tier",
      tier,
    );
    if (tier === "high") await expect(page.locator("feImage")).toHaveCount(3);
    const times = await page.locator("[data-backdrop]").evaluate(
      (el) =>
        new Promise<number[]>((resolve) => {
          const frames: number[] = [];
          let start: number;
          function pan(t: number) {
            start ??= t;
            (el as HTMLElement).style.transform =
              `translate3d(${64 * Math.sin(t / 500)}px,${40 * Math.cos(t / 300)}px,0)`;
            if (t - start >= 500) frames.push(t);
            if (t - start < 5500) requestAnimationFrame(pan);
            else resolve(frames);
          }
          requestAnimationFrame(pan);
        }),
    );
    const intervals = times.slice(1).map((t, i) => +(t - times[i]).toFixed(2));
    const fps = (1000 * intervals.length) / (times.at(-1)! - times[0]);
    const p95 = [...intervals].sort((a, b) => a - b)[
      Math.floor(intervals.length * 0.95)
    ];
    await mkdir(perf, { recursive: true });
    await writeFile(
      `${perf}/glass-${tier}.json`,
      JSON.stringify({
        browser: browser.version(),
        headless: true,
        width,
        tier,
        fps,
        p95,
        intervals,
      }) + "\n",
    );
    console.log(tier, fps, p95);
    expect(fps).toBeGreaterThanOrEqual(tier === "high" ? 60 : 55);
  });
