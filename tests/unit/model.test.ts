import { expect, test } from "vitest";
import { demo } from "../../scripts/demo";
import {
  simple,
  validate,
  withinFootprint,
  type Point,
} from "../../src/lib/model";
test("demo footprint permits boundary points in either winding", () => {
  const ring: Point[] = [
    [0, 0],
    [4, 0],
    [4, 2],
    [0, 2],
    [0, 0],
  ];
  for (const polygon of [ring, [...ring].reverse()]) {
    expect(withinFootprint(polygon, [2, 1])).toBe(true);
    expect(withinFootprint(polygon, [0, 0])).toBe(true);
    expect(withinFootprint(polygon, [4, 1])).toBe(true);
    expect(withinFootprint(polygon, [5, 1])).toBe(false);
    expect(withinFootprint(polygon, [-1, 0])).toBe(false);
  }
});
test("closed and non-crossing", () => {
  expect(
    simple([
      [0, 0],
      [1, 1],
      [0, 1],
      [1, 0],
      [0, 0],
    ]),
  ).toBe(false);
  expect(
    simple([
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]),
  ).toBe(false);
});
test("reject isolated entrance groups", () => {
  const c = demo();
  c.edges = c.edges.filter((e) => e.to !== "W-path");
  expect(() => validate(c)).toThrow(/Teilgraph/);
});
test("panorama links must be unique and point to another view", () => {
  const c = demo();
  const view = c.panoramas![0];
  view.links.push({ ...view.links[0] });
  expect(() => validate(c)).toThrow(/Panorama/);
  view.links[1].to = view.id;
  expect(() => validate(c)).toThrow(/Panorama/);
});
test("reject unreachable door, duplicates and mixed provenance", () => {
  const c = demo();
  const room = c.places.find((p) => p.kind === "room")!;
  c.edges = c.edges.filter((e) => e.to !== room.node);
  expect(() => validate(c)).toThrow(/erreichbar/);
  c.places.push({ ...room, id: "copy", provenance: "manual" });
  expect(() => validate(c)).toThrow(/Demo.*doppelt/);
});
