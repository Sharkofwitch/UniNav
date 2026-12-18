import { test, expect } from "@playwright/test";
import sharp from "sharp";
import { evidence } from "./evidence";
const api = "/api/admin";
const headers = { Origin: "http://127.0.0.1:3219", "X-UniNav": "1" };
const campus = "simulation";
const password = (name: string) => process.env.UNINAV_TEST_KEY + name;
for (const name of ["admin", "editor", "viewer"]) {
  test(`Admin API · ${name}`, async ({ request }) => {
    const post = (data: unknown) => request.post(api, { headers, data });
    expect((await post({ action: "read", campus })).status()).toBe(401);
    expect(
      (
        await request.post(api, {
          data: { action: "login", name, password: password(name) },
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await post({ action: "login", name, password: password(name) })
      ).status(),
    ).toBe(200);
    const { data, version } = await (
      await post({ action: "read", campus })
    ).json();
    const room = data.places.find((p: { id: string }) => p.id === "O2.267");
    const draft = { action: "draft", version, campus, data };
    const file = await request.post(api + "?kind=plan&campus=simulation", {
      headers: { ...headers, "content-type": "image/png" },
      data: Buffer.from("not an image"),
    });
    expect(file.status()).toBe(name === "admin" ? 422 : 403);
    if (name !== "admin") {
      const real = await (await post({ action: "read", campus: "upb" })).json();
      expect(
        (
          await post({
            action: "draft",
            campus: "upb",
            version: real.version,
            data: real.data,
          })
        ).status(),
      ).toBe(403);
      expect((await post({ ...draft, action: "publish" })).status()).toBe(403);
      expect(
        (
          await post({ action: "rollback", version, campus, revision: 2 })
        ).status(),
      ).toBe(403);
      room.building = "W";
      expect((await post(draft)).status()).toBe(403);
      room.building = "O";
      if (name === "editor") {
        const ownRing = room.ring;
        room.ring = data.places.find(
          (p: { id: string }) => p.id === "W2.267",
        ).ring;
        expect((await post(draft)).status()).toBe(403);
        room.ring = ownRing;
        const foreign = {
          ...data.edges[0],
          id: "cross-building",
          kind: "hall",
          from: "O0h",
          to: "W0h",
          verified: false,
        };
        expect(
          (
            await post({
              ...draft,
              data: { ...data, edges: [...data.edges, foreign] },
            })
          ).status(),
        ).toBe(403);
        const other = await request.post(
          api + "?kind=plan&campus=simulation&scope=W",
          {
            headers: { ...headers, "content-type": "image/png" },
            data: Buffer.from("not an image"),
          },
        );
        expect(other.status()).toBe(403);
      }
    }
    room.name = "Redaktion";
    if (name === "editor") delete room.capacity;
    expect((await post(draft)).status()).toBe(name === "viewer" ? 403 : 200);
    if (name !== "viewer") expect((await post(draft)).status()).toBe(409);
    await post({ action: "logout" });
    expect((await post({ action: "read", campus })).status()).toBe(401);
  });
}
test("parallel drafts conflict and rollback preserves OSM provenance", async ({
  request,
  page,
}) => {
  const campus = "upb";
  const clients = [request, page.request];
  const snapshots = await Promise.all(
    clients.map(async (client) => {
      const login = await client.post(api, {
        headers,
        data: { action: "login", name: "admin", password: password("admin") },
      });
      expect(login.status()).toBe(200);
      return (
        await client.post(api, { headers, data: { action: "read", campus } })
      ).json();
    }),
  );
  const { published, history, version } = snapshots[0];
  const writes = await Promise.all(
    clients.map((client, i) => {
      const data = snapshots[i].data;
      data.places[0].name = `QA ${i}`;
      data.places[0].originalProvenance = "official";
      return client.post(api, {
        headers,
        data: { action: "draft", campus, version, data },
      });
    }),
  );
  expect(writes.map((r) => r.status()).sort()).toEqual([200, 409]);
  const saved = await writes.find((r) => r.ok())!.json();
  expect(saved.data.places[0].provenance).toBe("manual");
  expect(saved.data.places[0].originalProvenance).toBe("osm");
  const restored = await request.post(api, {
    headers,
    data: {
      action: "rollback",
      campus,
      version: saved.version,
      revision: history[0].id,
    },
  });
  expect(restored.status()).toBe(200);
  expect((await restored.json()).published).toEqual(published);
});
test("field review, quality filters and an invalid file replace the previous preview", async ({
  page,
}) => {
  await page.goto("/admin");
  await page.getByLabel("Benutzername").fill("admin");
  await page.getByLabel("Passwort").fill(password("admin"));
  await page.getByText("Anmelden").click();
  const quality = page.getByLabel("Datenqualität filtern");
  await quality.selectOption("panorama");
  await expect(page.getByLabel("Name O2.267", { exact: true })).toHaveCount(0);
  await quality.selectOption("all");
  await page.getByText("Angaben zu O2.267", { exact: true }).click();
  await page
    .getByLabel("Englischer Name")
    .filter({ visible: true })
    .fill("Seminar test");
  await page.getByText("Alle Änderungen vergleichen").click();
  await expect(page.locator("aside pre")).toContainText(
    /Englischer Name: .* → "Seminar test"/,
  );
  await page.getByText("Medienreferenzen").click();
  await expect(
    page.getByText("Panorama · O2.267:", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Daten", exact: true }).click();
  const file = page.getByLabel("Campusdatei importieren");
  await file.setInputFiles({
    name: "rooms.CSV",
    mimeType: "text/csv",
    buffer: Buffer.from("id,code,name,en\nO2.267,O2.267,Test,Example"),
  });
  await expect(page.getByText("Arbeitskopie übernehmen")).toBeEnabled();
  await file.setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{"),
  });
  await expect(page.getByText("Arbeitskopie übernehmen")).toHaveCount(0);
  await page.getByRole("button", { name: "Karte", exact: true }).click();
  await page.getByText("Abschnitt bearbeiten oder sperren").click();
  await page.getByLabel(/Breite in cm/).fill("122");
  await expect(page.locator("aside pre")).toContainText(
    /Breite \(cm\): .* → 122/,
  );
  await page.getByLabel("Gesperrt bis").fill("2099-12-30T12:00");
  await page.getByText("Sperrung vormerken").click();
  await expect(page.locator("aside pre")).toContainText("Gesperrt bis:");
  await page.getByText(/Sperrung entfernen/).click();
  await expect(page.locator("aside pre")).not.toContainText("Gesperrt bis:");
  await page.getByLabel("Etage", { exact: true }).selectOption("");
  await page.getByText("Wegpunkt bearbeiten", { exact: true }).click();
  const node = page.getByLabel("Wegpunkt auf dieser Ebene");
  await node.selectOption("stop");
  await expect(
    page.getByText("Wegpunkt entfernen", { exact: true }),
  ).toBeDisabled();
  await node.selectOption("fork");
  const lon = page.getByLabel("Längengrad");
  await lon.fill(String(Number(await lon.inputValue()) + 0.0001));
  await page.getByText("Wegpunkt verschieben").click();
  await expect(page.locator("aside pre")).toContainText("Position:");
  await expect(page.locator("aside pre")).toContainText("Länge:");
  await page.getByRole("button", { name: /Zurück ·/ }).click();
  await expect(page.locator("aside pre")).not.toContainText("Position:");
  await node.selectOption("fork");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByText("Wegpunkt entfernen", { exact: true }).click();
  await expect(page.locator("aside pre")).toContainText("Wegpunkt entfernt:");
  await expect(
    page.getByRole("button", { name: "Veröffentlichen" }),
  ).toBeDisabled();
});
test("panorama upload, hot spot, public preview and rollback", async ({
  page,
  request,
}) => {
  const post = (data: unknown) => page.request.post(api, { headers, data });
  await post({ action: "login", name: "admin", password: password("admin") });
  const before = await (await post({ action: "read", campus })).json();
  const buffer = await sharp({
    create: { width: 1024, height: 512, channels: 3, background: "#445566" },
  })
    .png()
    .toBuffer();
  const upload = await page.request.post(
    api + "?kind=panorama&campus=simulation",
    { headers: { ...headers, "content-type": "image/png" }, data: buffer },
  );
  expect(upload.status()).toBe(200);
  const { media } = await upload.json();
  const url = `/api/media/${media}`;
  expect((await request.get(url)).status()).toBe(404);
  const data = structuredClone(before.data);
  data.panoramas.push({
    ...data.panoramas[0],
    id: "qa-view",
    media,
    place: "W",
    heading: 90,
    links: [],
  });
  data.panoramas[0].links.push({ to: "qa-view", yaw: 80, pitch: -5 });
  const invalid = structuredClone(data);
  invalid.panoramas.at(-1).links.push({ to: "qa-view", yaw: 0, pitch: 0 });
  expect(
    (
      await post({
        action: "publish",
        campus,
        version: before.version,
        data: invalid,
      })
    ).status(),
  ).toBe(422);
  const result = await post({
    action: "publish",
    campus,
    version: before.version,
    data,
  });
  expect(result.status()).toBe(200);
  try {
    for (const [suffix, width] of [
      ["", 1024],
      ["?preview", 768],
    ] as const) {
      const response = await request.get(url + suffix);
      expect(response.status()).toBe(200);
      expect(response.headers()["cache-control"]).toContain("no-store");
      expect(await sharp(await response.body()).metadata()).toMatchObject({
        format: "webp",
        width,
        height: width / 2,
      });
    }
    const snapshot = await (await request.get("/api/campus?demo")).json();
    expect(snapshot.data.panoramas.at(-1)).toMatchObject({
      place: "W",
      heading: 90,
      media,
    });
  } finally {
    const restored = await post({
      action: "rollback",
      campus,
      version: (await result.json()).version,
      revision: before.history[0].id,
    });
    expect(restored.status()).toBe(200);
  }
  expect((await request.get(url + "?preview")).status()).toBe(404);
  expect((await page.request.get(url)).status()).toBe(200);
});
for (const width of [390, 820, 1440])
  for (const colorScheme of ["light", "dark"] as const)
    test(`S7 ${width} ${colorScheme} plan → room → graph → draft → publish → rollback`, async ({
      page,
      request,
    }) => {
      test.setTimeout(60000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/admin");
      const login = async (name: string) => {
        await page.getByLabel("Benutzername").fill(name);
        await page.getByLabel("Passwort").fill(password(name));
        await page.getByText("Anmelden").click();
      };
      const scoped = colorScheme === "dark";
      await login(scoped ? "editor" : "admin");
      await page.getByRole("button", { name: "Karte", exact: true }).click();
      await expect(page.locator(".drawing")).toBeInViewport();
      for (const strip of await page
        .locator(".admin-strip,.work .chipbar")
        .all())
        expect(
          await strip.evaluate((el) => el.scrollWidth - el.clientWidth),
        ).toBeLessThanOrEqual(1);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      await page.screenshot({
        path: evidence(`editor-entry/${width}-${colorScheme}`),
      });
      if (scoped)
        await expect(
          page.getByLabel("Etage", { exact: true }).locator("option"),
        ).toHaveCount(2);
      const plan = await sharp({
        create: { width: 600, height: 440, channels: 3, background: "#e1e9fa" },
      })
        .png()
        .toBuffer();
      await page.getByText("Passpunkte", { exact: true }).click();
      await page.locator("input[type=file]").setInputFiles({
        name: "demo.png",
        mimeType: "image/png",
        buffer: plan,
      });
      await expect(page.locator("image")).toHaveCount(1);
      const svg = page.locator(".drawing");
      async function click(x: number, y: number) {
        const box = (await svg.boundingBox())!;
        await svg.click({
          position: { x: (x * box.width) / 600, y: (y * box.height) / 440 },
        });
      }
      await click(130, 110);
      await click(470, 110);
      await click(130, 330);
      await page.getByText("Ausrichten", { exact: true }).click();
      await expect(page.getByText("Deckkraft")).toBeVisible();
      await page.getByRole("button", { name: "Raum", exact: true }).click();
      await page.getByPlaceholder("Raumcode").fill("DEMO-QA");
      await click(167, 276);
      await click(230, 276);
      await click(230, 320);
      await click(167, 320);
      await page.getByText("Polygon schließen").click();
      await expect(page.getByText(/Raum nicht erreichbar/)).toBeVisible();
      await click(210, 276);
      await page.getByRole("button", { name: "Verbindung" }).click();
      await click(210, 276);
      await click(300, 244);
      await expect(page.getByText("Graph gültig")).toBeVisible();
      await page.screenshot({
        path: evidence(`admin/${width}-${colorScheme}`),
        fullPage: true,
      });
      await page.getByText("Entwurf speichern").click();
      await expect(
        page.getByRole("heading", { name: "Orte", exact: true }),
      ).toBeVisible();
      const live = async () =>
        JSON.stringify(await (await request.get("/api/campus?demo")).json());
      expect(await live()).not.toContain("DEMO-QA");
      if (scoped) {
        await expect(
          page.getByText("Veröffentlichen", { exact: true }),
        ).toHaveCount(0);
        await page.getByText("Abmelden").click();
        await login("admin");
      }
      page.on("dialog", (d) => d.accept());
      await page.getByText("Veröffentlichen", { exact: true }).click();
      await expect.poll(live).toContain("DEMO-QA");
      expect(await live()).not.toContain("controls");
      await page.getByText("Verlauf", { exact: true }).click();
      await page.getByText("Wiederherstellen", { exact: true }).last().click();
      await expect.poll(live).not.toContain("DEMO-QA");
      expect(errors).toEqual([]);
    });
