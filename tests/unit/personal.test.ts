import { test, expect } from "vitest";
import { demo } from "../../scripts/demo";
import { appearance, decodePersonal, lookLink } from "../../src/lib/personal";
import { route } from "../../src/lib/routing";
const data = demo();
const prefs = {
  version: 1,
  campus: data.id,
  theme: "auto",
  accent: "green",
  opaque: false,
  large: true,
  speed: 1,
  profile: "easy",
  favorites: ["O"],
  home: "O",
  entries: [{ id: "O", note: "private", collection: "class" }],
};
test("personal import rejects malformed or cross-campus data, links omit all personal data", () => {
  const parsed = decodePersonal(JSON.stringify(prefs), data);
  expect(parsed).toEqual(prefs);
  const link = JSON.stringify(appearance(parsed));
  expect(link).not.toContain("private");
  expect(
    lookLink(`#look=${encodeURIComponent(JSON.stringify(prefs))}`),
  ).toEqual({ theme: "auto", accent: "green", opaque: false, large: true });
  for (const delta of [
    { version: 2 },
    { campus: "upb" },
    { favorites: ["missing"] },
    { speed: -3 },
    { entries: [...prefs.entries, ...prefs.entries] },
  ]) {
    expect(() =>
      decodePersonal(JSON.stringify({ ...prefs, ...delta }), data),
    ).toThrow();
  }
});
test("walking speed changes walking time but not lift delay", () => {
  const trip = (walkingSpeed: number) =>
    route({ ...data, walkingSpeed }, "stop", "O2.267d", "stepfree")!;
  expect(trip(0.8).seconds - trip(1.6).seconds).toBeCloseTo(
    trip(0.8).meters / 1.6,
  );
});
