import { test, expect } from "vitest";
import { demo } from "../../scripts/demo";
import { alternatives, route } from "../../src/lib/routing";

// Two approaches to a junction: a fast right turn and a slower straight path.
function junction() {
  const c = demo();
  const node = c.nodes[0],
    edge = c.edges[0];
  c.nodes = [
    [0, 0],
    [10, 0],
    [0, 10],
    [10, 10],
    [20, 10],
  ].map(([x, y], i) => ({
    ...node,
    id: String(i),
    position: [8.77 + x / 69000, 51.708 + y / 111200],
  }));
  c.edges = [
    [0, 1],
    [1, 3],
    [0, 2],
    [2, 3],
    [3, 4],
  ].map(([a, b]) => ({
    ...edge,
    id: `${a}-${b}`,
    from: String(a),
    to: String(b),
    length: a === 0 && b === 2 ? 12 : 10,
    oneWay: true,
  }));
  return c;
}
test("easy retains a slower arrival heading when it avoids an extra turn", () => {
  const c = junction();
  expect(route(c, "0", "4")?.meters).toBe(30);
  const easy = route(c, "0", "4", "easy")!;
  expect(easy.legs.map((l) => l.to.id)).toEqual(["2", "3", "4"]);
  expect(easy.seconds).toBeCloseTo(32 / 1.3);
});
test("distance minimization does not erase real delays from the estimate", () => {
  const c = junction();
  c.edges[0].extra = 25;
  expect(route(c, "0", "4")?.meters).toBe(32);
  const shortest = route(c, "0", "4", "shortest")!;
  expect(shortest.meters).toBe(30);
  expect(shortest.seconds).toBeCloseTo(30 / 1.3 + 25);
});
test("relaxed caps all suggestions at 1.6 times the fastest permitted route", () => {
  const data = junction();
  data.edges[0].kind = "stairs";
  const request = { data, start: "0", end: "4", profile: "relaxed" as const };
  expect(alternatives(request)[0].meters).toBe(32);
  data.edges[2].length = 29;
  expect(route(data, "0", "4", "relaxed")?.meters).toBe(30);
  expect(alternatives(request).map((r) => r.meters)).toEqual([30]);
  expect(
    alternatives({ ...request, exclude: ["stairs"] }).map((r) => r.meters),
  ).toEqual([49]);
});
