import { test, expect } from "vitest";
import { demo } from "../../scripts/demo";
import { appearance, decodePersonal, lookLink } from "../../src/lib/personal";
import { route } from "../../src/lib/routing";
import { defaults } from "../../src/lib/map-options";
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
test("import validates the whole map and saved exclusions; appearance stays separate", () => {
  const rule = { target: "stairs", expires: null };
  const full = { ...prefs, map: { ...defaults, pitch: 35 }, avoid: [rule] };
  expect(decodePersonal(JSON.stringify(full), data)).toEqual(full);
  expect(
    appearance(decodePersonal(JSON.stringify(full), data)),
  ).not.toHaveProperty("avoid");
  expect(
    appearance(decodePersonal(JSON.stringify(full), data)),
  ).not.toHaveProperty("map");
  for (const delta of [
    { map: { ...defaults, pitch: 61 } },
    { map: { ...defaults, mode: "hybrid" } },
    { map: { ...defaults, outer: "blue" } },
    { avoid: [rule, rule] },
    { avoid: [{ target: "area:other", expires: null }] },
    { avoid: [{ ...rule, expires: 0 }] },
  ]) {
    expect(() =>
      decodePersonal(JSON.stringify({ ...full, ...delta }), data),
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
