import { test, expect } from "vitest";
import { demo } from "../../scripts/demo";
import { route } from "../../src/lib/routing";
import { progress, deviation } from "../../src/lib/progress";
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
