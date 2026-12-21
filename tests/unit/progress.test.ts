import { test, expect } from "vitest";
import { demo } from "../../scripts/demo";
import { alternatives, route } from "../../src/lib/routing";
import { progress, deviation, locate } from "../../src/lib/progress";
test("three ordered stops can revisit a junction and return to the start", () => {
  const data = demo();
  const via = ["O-in", "W-in", "O-in"];
  const [trip] = alternatives({
    data,
    start: "stop",
    end: "stop",
    via,
    profile: "standard",
  });
  let passed = 0;
  for (const [id, count] of [
    ["stop", 0],
    ["O-in", 1],
    ["stop", 1],
    ["W-in", 2],
    ["O-in", 3],
    ["stop", 3],
  ] as const) {
    const node = data.nodes.find((n) => n.id === id)!;
    const fix = locate(trip, node.position, 4, 0, via, passed);
    expect(fix.passed).toBe(count);
    expect(fix.arrived).toBe(id === "stop" && count === 3);
    passed = fix.passed;
  }
});
test("overlapping return path stays locked until a precise stop fix", () => {
  const r = route(demo(), "stop", "O2.267d")!;
  const [a, b] = r.legs;
  const trip = {
    ...r,
    legs: [
      a,
      b,
      { ...b, from: b.to, to: b.from },
      { ...a, from: a.to, to: a.from },
    ],
  };
  const via = [b.to.id];
  const fix = (n: typeof a.from, accuracy: number, passed = 0) =>
    locate(trip, n.position, accuracy, 0, via, passed);
  expect(fix(a.from, 4).arrived).toBe(false);
  expect(fix(b.to, 20).passed).toBe(0);
  expect(fix(b.to, 4).passed).toBe(1);
  expect(fix(a.from, 4, 1)).toMatchObject({ leg: 3, arrived: true });
});
test("outdoor segment projection ignores indoor paths and noisy fixes", () => {
  const r = route(demo(), "stop", "O2.267d")!;
  const { from, to } = r.legs[1];
  const match = progress(
    r,
    [(from.position[0] + to.position[0]) / 2, from.position[1]],
    0,
  );
  expect(match.leg).toBe(1);
  expect(match.fraction).toBeCloseTo(0.5);
  expect(progress(r, r.legs.at(-1)!.to.position, 3).gap).toBe(Infinity);
  expect(
    [30, 31, 9, 38, 19, 40, 41].map((gap, i) => deviation(i, gap, 5)),
  ).toEqual([1, 2, 0, 4, 4, 6, 7]);
  expect(deviation(2, 80, 40)).toBe(0);
});
