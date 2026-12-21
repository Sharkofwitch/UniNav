import { test, expect } from "@playwright/test";
import { random } from "../../src/lib/live";
import { writeFile } from "node:fs/promises";
test.use({ locale: "de-DE" });
test("saved home needs additional consent each session", async ({ page }) => {
  await page.goto("/b/w461392076");
  await page.getByText("Notiz & Sammlung").click();
  await page.getByLabel("Als Zuhause festlegen").check();
  await page.locator(".personal-settings").getByText("Speichern").click();
  await page.goto("/app");
  await page.getByText("Live-Standort", { exact: true }).click();
  for (let i = 0; i < 2; i++) {
    await page.getByText("Gruppe erstellen").click();
    await page.getByLabel("Anzeigename").fill("Test");
    await page.getByLabel("Manueller Check-in").selectOption("w461392076");
    const send = page.getByText("Check-in senden");
    await expect(send).toBeDisabled();
    await page.getByLabel(/Zuhause-Ort/).check();
    await expect(send).toBeEnabled();
    await page.getByText("Gruppe verlassen").click();
  }
});
test("live GPS requires consent and stops locally while offline", async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    let previous: PositionErrorCallback | null | undefined;
    window.addEventListener("old-denial", () =>
      previous?.({ code: 1 } as GeolocationPositionError),
    );
    Object.defineProperty(navigator, "geolocation", {
      value: {
        watchPosition(
          fn: PositionCallback,
          error?: PositionErrorCallback | null,
        ) {
          previous ??= error;
          document.body.dataset.locating = "yes";
          fn({
            timestamp: Date.now(),
            coords: { longitude: 8.7721158, latitude: 51.7070786, accuracy: 4 },
          } as GeolocationPosition);
          return 2;
        },
        clearWatch() {
          document.body.dataset.locating = "no";
        },
      },
    });
  });
  const bodies: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/live")) bodies.push(r.postData() ?? "");
  });
  await page.goto("/app");
  await page.getByText("Live-Standort", { exact: true }).click();
  await page.getByText("Gruppe erstellen").click();
  await page.getByLabel("Anzeigename").fill("GPS-Private-72");
  expect(await page.locator("body").getAttribute("data-locating")).toBeNull();
  await page.getByText("Außenposition teilen").click();
  await expect(page.locator(".member-pin")).toContainText("GPS-Private-72");
  expect(bodies.join(" ")).not.toMatch(/GPS-Private-72|8\.7721158|51\.7070786/);
  for (const hidden of [true, false]) {
    await page.evaluate((value) => {
      Object.defineProperty(document, "hidden", { configurable: true, value });
      document.dispatchEvent(new Event("visibilitychange"));
      if (!value) window.dispatchEvent(new Event("old-denial"));
    }, hidden);
    await expect(page.locator("body")).toHaveAttribute(
      "data-locating",
      hidden ? "no" : "yes",
    );
  }
  await expect(page.getByText("Ortung aktiv", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByText(/Teilen aktiv/).click();
  await context.setOffline(true);
  await page.getByText("Teilen beenden").click();
  await expect(page.locator("body")).toHaveAttribute("data-locating", "no");
  await context.setOffline(false);
  await page.getByText("Löschung wiederholen").click();
  await expect(page.getByText("Beitrag gelöscht.")).toBeVisible();
});
test("a rapid tab switch discards a fix pending encryption", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let runs = 0;
    Object.defineProperty(navigator, "geolocation", {
      value: {
        watchPosition(fn: PositionCallback) {
          const id = ++runs;
          if (id === 1)
            queueMicrotask(() => {
              fn({
                timestamp: Date.now(),
                coords: {
                  longitude: 8.7721158,
                  latitude: 51.7070786,
                  accuracy: 4,
                },
              } as GeolocationPosition);
              for (const value of [true, false]) {
                Object.defineProperty(document, "hidden", {
                  configurable: true,
                  value,
                });
                document.dispatchEvent(new Event("visibilitychange"));
              }
            });
          document.body.dataset.watches = String(id);
          return id;
        },
        clearWatch() {},
      },
    });
  });
  let sent = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/live") && r.postDataJSON().action === "send")
      sent++;
  });
  await page.goto("/app");
  await page.getByText("Live-Standort", { exact: true }).click();
  await page.getByText("Gruppe erstellen").click();
  await page.getByLabel("Anzeigename").fill("Test");
  await page.getByText("Außenposition teilen").click();
  await expect(page.locator("body")).toHaveAttribute("data-watches", "2");
  await page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/live") &&
      r.request().postDataJSON().action === "read",
  );
  expect(sent).toBe(0);
  await page.getByText("Teilen beenden").click();
  await expect(page.getByText("Beitrag gelöscht.")).toBeVisible();
});
test("relay expires a live group and refuses late updates", async ({
  request,
  baseURL,
}) => {
  const post = (data: object) =>
    request.post("/api/live", {
      headers: { origin: baseURL!, "x-uninav": "1" },
      data,
    });
  const { group } = await (await post({ action: "create", ttl: 1 })).json();
  const viewer = random();
  const owner = await (await post({ action: "join", group, viewer })).json();
  const send = { action: "send", group, ...owner, packet: "a".repeat(60) };
  expect((await post(send)).ok()).toBe(true);
  await expect
    .poll(async () => (await post({ action: "read", group, viewer })).status())
    .toBe(410);
  expect((await post(send)).status()).toBe(410);
});
test("S12 S13 · check-in, consent, key isolation, offline stop", async ({
  page,
  browser,
  context,
}) => {
  const reader = await browser.newPage({ locale: "de-DE" });
  const traffic: string[] = [];
  for (const p of [page, reader])
    p.on("request", (r) =>
      traffic.push(r.url().split("#")[0] + (r.postData() ?? "")),
    );
  try {
    await page.goto("/app");
    await page.getByText("Live-Standort", { exact: true }).click();
    await page.getByText("Gruppe erstellen").click();
    await page.getByText("Teilen · QR").click();
    const url = await page.locator(".poster small").innerText();
    expect(url).toMatch(/#live=[\w-]{43}\.[\w-]{43}$/);
    await page.keyboard.press("Escape");
    await reader.goto(url);
    await reader.getByText("Nur ansehen").click();
    await expect(reader.getByText(/verbunden · bis/)).toBeVisible();
    await page.getByLabel("Anzeigename").fill("Alice-Private-71");
    await page.getByLabel("Manueller Check-in").selectOption("w64748318");
    await page.getByText("Treffpunkt auf Karte wählen").click();
    await page.getByRole("button", { name: "A", exact: true }).click();
    await expect(page.getByLabel("Treffpunkt vorschlagen")).toHaveValue(
      "w461392076",
    );
    const samples: number[] = [];
    for (const name of [
      "Alice-Private-71",
      "Alice-Private-72",
      "Alice-Private-73",
    ]) {
      await page.getByLabel("Anzeigename").fill(name);
      const t = Date.now();
      await page.getByText("Check-in senden").click();
      await expect(
        reader.locator(".live strong").filter({ hasText: name }),
      ).toBeVisible();
      samples.push(Date.now() - t);
    }
    const median = [...samples].sort((a, b) => a - b)[1];
    console.log("Live delivery ms", samples, median);
    await writeFile(
      "test-results/live-timing.json",
      JSON.stringify({ network: "localhost", samples, median }),
    );
    expect(median).toBeLessThanOrEqual(3000);
    await expect(
      reader.locator(".live .sr-only").filter({ hasText: "Alice-Private-73" }),
    ).toHaveCSS("width", "1px");
    await expect(reader.locator(".live")).toContainText("Treffpunkt: A");
    expect(traffic.join(" ")).not.toContain("Alice-Private-");
    expect(traffic.join(" ")).not.toContain(url.split(".").at(-1)!);
    await context.setOffline(true);
    await page.getByText("Teilen beenden").click();
    await expect(page.getByText(/Löschung nicht bestätigt/)).toBeVisible();
    await context.setOffline(false);
    await page.getByText("Löschung wiederholen").click();
    await expect(page.getByText("Beitrag gelöscht.")).toBeVisible();
    await expect(reader.locator(".live")).toContainText("abgelaufen");
    await expect(reader.locator(".member-pin")).toHaveCount(0);
  } finally {
    await reader.close();
  }
});
test("S13 · two independent check-ins and individual withdrawal", async ({
  page,
  browser,
}) => {
  const guest = await browser.newPage({ locale: "de-DE" });
  try {
    await page.goto("/app");
    await page.getByText("Live-Standort", { exact: true }).click();
    await page.getByText("Gruppe erstellen").click();
    await page.getByText("Teilen · QR").click();
    const url = await page.locator(".poster small").innerText();
    await page.keyboard.press("Escape");
    await guest.goto(url);
    await guest.getByText("Nur ansehen").click();
    for (const [client, name] of [
      [page, "Lina"],
      [guest, "Sam"],
    ] as const) {
      await client.getByLabel("Anzeigename").fill(name);
      await client
        .getByLabel("Treffpunkt vorschlagen")
        .selectOption("w461392076");
      await client.getByLabel("Manueller Check-in").selectOption("w461392076");
      await client.getByText("Check-in senden").click();
      if (client === page) {
        await expect(
          guest.locator(".live strong").filter({ hasText: "Lina" }),
        ).toBeVisible();
        await expect(guest.getByText("Alle da", { exact: true })).toHaveCount(
          0,
        );
      }
    }
    for (const client of [page, guest])
      await expect(client.getByText("Alle da", { exact: true })).toBeVisible();
    await expect(guest.locator(".member-pin")).toHaveCount(2);
    await guest.evaluate(() => {
      const readTime = Date.now;
      Date.now = () => readTime() + 31000;
    });
    await expect(guest.getByText("Alle da", { exact: true })).toHaveCount(0);
    await expect(guest.locator(".member-pin")).toHaveCount(0);
    await expect(
      guest
        .locator(".live small")
        .filter({ hasText: /Veraltet .*Keine Ankunftszeit/ }),
    ).toHaveCount(2);
    await guest.getByText("Teilen beenden").click();
    await expect(guest.getByText("Beitrag gelöscht.")).toBeVisible();
    await expect(page.getByText("Alle da", { exact: true })).toHaveCount(0);
    await expect(
      page.locator(".live strong").filter({ hasText: "Lina" }),
    ).toBeVisible();
    await expect(
      page.locator(".live strong").filter({ hasText: "Sam" }),
    ).toHaveCount(0);
    await page.getByText("Teilen beenden").click();
    await expect(page.getByText("Beitrag gelöscht.")).toBeVisible();
  } finally {
    await guest.close();
  }
});
test("relay limits senders, packet size, write and delete credentials", async ({
  request,
  baseURL,
}) => {
  const post = (data: object) =>
    request.post("/api/live", {
      headers: { origin: baseURL!, "x-uninav": "1" },
      data,
    });
  expect((await post({ action: "create", ttl: 86401 })).status()).toBe(400);
  const { group } = await (await post({ action: "create", ttl: 600 })).json();
  const viewer = random();
  const join = (id = random()) => post({ action: "join", group, viewer: id });
  const owner = await (await join()).json();
  const second = await (await join(viewer)).json();
  for (let i = 2; i < 8; i++) expect((await join()).ok()).toBe(true);
  expect((await join()).status()).toBe(409);
  const data = { group, ...owner, action: "send", packet: "a".repeat(60) };
  expect((await post({ ...data, packet: "a".repeat(1025) })).status()).toBe(
    400,
  );
  expect((await post({ ...data, token: second.token })).status()).toBe(403);
  expect((await post(data)).ok()).toBe(true);
  expect((await post(data)).status()).toBe(429);
  expect(
    (
      await post({ group, ...owner, action: "stop", token: second.token })
    ).status(),
  ).toBe(403);
  expect(
    (await post({ action: "read", group, viewer: random() })).status(),
  ).toBe(409);
  const read = await post({ action: "read", group, viewer });
  expect(read.headers()["cache-control"]).toContain("no-store");
  expect(await read.text()).not.toContain(owner.token);
});
