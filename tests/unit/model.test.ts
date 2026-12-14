import { expect, test } from "vitest";
import { demo } from "../../scripts/demo";
import { simple, validate } from "../../src/lib/model";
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
test("reject unreachable door, duplicates and mixed provenance", () => {
  const c = demo();
  const room = c.places.find((p) => p.kind === "room")!;
  c.edges = c.edges.filter((e) => e.to !== room.node);
  expect(() => validate(c)).toThrow(/erreichbar/);
  c.places.push({ ...room, id: "copy", provenance: "manual" });
  expect(() => validate(c)).toThrow(/Demo.*doppelt/);
});
