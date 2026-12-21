import { expect, test } from "@playwright/test";
import { evidence } from "./evidence";

test.use({ locale: "de-DE", viewport: { width: 390, height: 844 } });
for (const colorScheme of ["light", "dark"] as const) {
  test(`S9 · Ziehen und Tastatur ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({
      colorScheme,
      reducedMotion: colorScheme === "dark" ? "reduce" : "no-preference",
    });
    await page.goto("/app");
    const sheet = page.locator(".sheet");
    const handle = page.locator(".handle");
    const box = page.getByRole("searchbox");
    const settled = async (size: number) => {
      await expect(sheet).toHaveAttribute("data-size", String(size));
      await expect
        .poll(() =>
          sheet.evaluate((el) =>
            (el as HTMLElement).style.getPropertyValue("--drag-height"),
          ),
        )
        .toBe("");
    };
    await expect(box).toBeInViewport({ ratio: 1 });
    await settled(0);
    await page.screenshot({ path: evidence(`sheet/peek-${colorScheme}`) });
    await handle.focus();
    await page.keyboard.press("Tab");
    await expect(box).toBeFocused();
    await settled(2);
    await page.keyboard.press("Shift+Tab");
    await expect(handle).toBeFocused();
    await handle.press("Home");
    await settled(0);
    const r = (await handle.boundingBox())!;
    await page.mouse.move(160, r.y + 20);
    await page.mouse.down();
    await page.mouse.move(160, r.y - 120, { steps: 10 });
    expect((await sheet.boundingBox())!.height).toBeGreaterThan(220);
    await page.mouse.move(160, r.y - 270, { steps: 25 });
    await page.mouse.up();
    await settled(1);
    await page.screenshot({ path: evidence(`sheet/medium-${colorScheme}`) });
    await handle.press("ArrowUp");
    await settled(2);
    await expect(
      page.getByRole("heading", { name: "Orte entdecken" }),
    ).toBeInViewport();
    await page.screenshot({ path: evidence(`sheet/large-${colorScheme}`) });
    await handle.press("Home");
    await settled(0);
    await box.fill("a");
    await settled(2);
    await expect(page.locator(".search-group").first()).toBeVisible();
    await box.press("ArrowDown");
    await expect(page.locator(".result").nth(1)).toHaveAttribute(
      "aria-current",
      "true",
    );
    await page.screenshot({ path: evidence(`sheet/search-${colorScheme}`) });
    await box.press("Escape");
    await settled(0);
    await handle.click();
    await settled(1);
    await handle.press("End");
    await settled(2);
    const opaque = page.getByLabel("Transparenz reduzieren");
    await opaque.check();
    for (const surface of await page.locator(".glass").all()) {
      await expect(surface).toHaveCSS("backdrop-filter", "none");
      await expect(surface).toHaveCSS("background-color", /^rgb\(/);
    }
    await page.reload();
    await expect(opaque).toBeChecked();
    await expect(sheet).toHaveCSS("backdrop-filter", "none");
    await page.getByRole("button", { name: /Darstellung/ }).click();
    await expect(page.locator("main")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: /Darstellung/ }).click();
    await expect(page.locator("main")).toHaveAttribute("data-theme", "dark");
    await page.setViewportSize({ width: 820, height: 844 });
    await expect(handle).toBeHidden();
    await expect(box).toBeInViewport({ ratio: 1 });
  });
}
test("S9 · Bewegungsreduktion während des Ziehens", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByRole("searchbox")).toBeInViewport();
  const handle = page.locator(".handle");
  const sheet = page.locator(".sheet");
  await page.mouse.move(160, (await handle.boundingBox())!.y + 16);
  await page.mouse.down();
  await page.mouse.move(160, 450, { steps: 8 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(sheet).toHaveCSS("height", "112px");
  await page.mouse.up();
  await expect(sheet).toHaveAttribute("data-size", "0");
  await handle.click();
  await expect(sheet).toHaveAttribute("data-size", "1");
  await expect(sheet).not.toHaveAttribute("style", /--drag-height/);
});

for (const interruption of ["Größenwechsel", "Capture-Verlust"]) {
  test(`S9 · ${interruption} während des Ziehens`, async ({ page }) => {
    await page.goto("/app");
    await expect(page.getByRole("searchbox")).toBeInViewport();
    const handle = page.locator(".handle");
    const sheet = page.locator(".sheet");
    await handle.evaluate((node) =>
      node.addEventListener(
        "gotpointercapture",
        (e) => {
          node.setAttribute(
            "data-test-pointer",
            String((e as PointerEvent).pointerId),
          );
        },
        { once: true },
      ),
    );
    await page.mouse.move(160, (await handle.boundingBox())!.y + 16);
    await page.mouse.down();
    await page.mouse.move(160, 450, { steps: 8 });
    await expect(sheet).toHaveAttribute("style", /--drag-height/);
    if (interruption === "Größenwechsel") {
      await page.locator("main").evaluate((el) => {
        el.style.height = "600px";
      });
    } else {
      await handle.evaluate((el) =>
        el.releasePointerCapture(Number(el.getAttribute("data-test-pointer"))),
      );
      await page.mouse.move(160, 449);
    }
    await expect(sheet).not.toHaveAttribute("style", /--drag-height/);
    await page.mouse.up();
    await expect(sheet).toHaveAttribute("data-size", "0");
    await handle.click();
    await expect(sheet).toHaveAttribute("data-size", "1");
  });
}
