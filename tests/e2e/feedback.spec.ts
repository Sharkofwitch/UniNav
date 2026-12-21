import { test, expect } from "@playwright/test";

test.use({ locale: "de-DE" });
const headers = { Origin: "http://127.0.0.1:3219", "X-UniNav": "1" };
const api = "/api/feedback";
test("manual feedback sends only category and dataset, totals restricted to admin", async ({
  page,
  request,
}) => {
  const campus = "simulation";
  const payload = { campus, category: "routing" };
  expect((await request.post(api, { data: payload })).status()).toBe(403);
  expect(
    (
      await request.post(api, {
        data: { ...payload, place: "O2.267" },
        headers,
      })
    ).status(),
  ).toBe(400);
  const sent: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(api)) sent.push(r.postData() ?? "");
  });
  await page.goto("/app?demo");
  await page.getByText("Einstellungen").click();
  await page.getByText("Freiwillige Rückmeldung").click();
  const send = page.getByText("Rückmeldung senden");
  await expect(send).toBeDisabled();
  await page
    .locator(".personal-settings")
    .getByLabel("Kategorie")
    .selectOption("routing");
  expect(sent).toHaveLength(0);
  await send.click();
  await expect(page.getByText("Rückmeldung gezählt.")).toBeVisible();
  await expect(send).toBeDisabled();
  expect(sent.map((text) => JSON.parse(text))).toEqual([payload]);
  const post = (data: unknown) => request.post("/api/admin", { data, headers });
  for (const name of ["viewer", "editor", "admin"]) {
    expect(
      (
        await post({
          action: "login",
          name,
          password: process.env.UNINAV_TEST_KEY + name,
        })
      ).status(),
    ).toBe(200);
    const snapshot = await (await post({ action: "read", campus })).json();
    if (name === "admin") {
      expect(snapshot.feedback).toEqual([{ category: "routing", count: 1 }]);
      expect(
        (await (await post({ action: "read", campus: "upb" })).json()).feedback,
      ).toEqual([]);
    } else expect(snapshot).not.toHaveProperty("feedback");
  }
});
