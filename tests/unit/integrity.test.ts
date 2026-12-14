import { test, expect } from "vitest";
import { demo } from "../../scripts/demo";
import { validate } from "../../src/lib/model";
import { nearest, route, instructions } from "../../src/lib/routing";
test("no shortcut across buildings or missing endpoint", () => {
  const c = demo();
  c.edges.find((e) => e.kind === "lift")!.to = "W2lift";
  expect(() => validate(c)).toThrow(/Übergang/);
  c.edges[0].to = "none";
  expect(() => validate(c)).toThrow(/Kante/);
});
test("invalid floor, broken room and duplicate ordinal", () => {
  const c = demo();
  c.levels[1].ordinal = c.levels[0].ordinal;
  c.places[0].level = "missing";
  c.levels.push({ ...c.levels[0], id: "missing", building: "none" });
  c.places[1].node = "bad";
  expect(() => validate(c)).toThrow(/Etage doppelt.*nicht verbunden.*Verweis/);
});
test("reject degenerate floor plan", () => {
  const c = demo();
  c.levels[0].plan = {
    media: "plan",
    controls: [
      [
        [0, 0],
        [1, 1],
      ],
      [
        [1, 0],
        [2, 2],
      ],
      [
        [0, 1],
        [3, 3],
      ],
    ],
  };
  expect(() => validate(c)).toThrow(/Passpunkte/);
});
test("nearest stays outdoors and within radius", () => {
  const c = demo();
  expect(nearest(c, [0, 0])).toBeUndefined();
  expect(nearest(c, c.nodes[0].position)?.id).toBe("stop");
  expect(route(c, "bad", "stop")).toBeNull();
  expect(
    instructions(c, route(c, "O2.267d", "stop", "covered")!, false).some((i) =>
      i.label.includes("Treppe"),
    ),
  ).toBe(true);
});
test("rain preference is not part of travel time", () => {
  const c = demo();
  expect(route(c, "stop", "fork", "covered")!.seconds).toBeCloseTo(
    route(c, "stop", "fork")!.seconds,
  );
});
