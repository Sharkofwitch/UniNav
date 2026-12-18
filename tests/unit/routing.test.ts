import { test, expect } from "vitest";
import { demo } from "../../scripts/demo";
import { route, instructions, alternatives } from "../../src/lib/routing";
import { validate } from "../../src/lib/model";
import { readFileSync } from "node:fs";
const c = demo(),
  end = "O2.267d";
test("comparison preserves profile constraints and actual travel times", () => {
  const request = { data: c, start: "stop", end };
  const paths = alternatives({ ...request, profile: "standard" });
  expect(paths).toHaveLength(2);
  expect(paths[1].legs.some((l) => l.edge.kind === "lift")).toBe(true);
  for (const path of paths)
    expect(path.seconds).toBeCloseTo(
      instructions(c, path, false).reduce((sum, s) => sum + s.seconds, 0),
    );
  const accessible = alternatives({ ...request, profile: "stepfree" });
  expect(accessible).toEqual([route(c, "stop", end, "stepfree")]);
});
test("four distinct corridors, ignoring parallel copies of the direct edge", () => {
  const data = demo(),
    edge = data.edges[0],
    node = data.nodes[0];
  data.edges.push({ ...edge, id: "copy" });
  for (const offset of [-6, -3, 3, 6]) {
    const id = `via${offset}`;
    data.nodes.push({
      ...node,
      id,
      position: [
        node.position[0] + offset / 69000,
        node.position[1] + 14 / 111200,
      ],
    });
    const length = Math.hypot(offset, 14);
    data.edges.push(
      { ...edge, id: id + "a", to: id, length },
      { ...edge, id: id + "b", from: id, length },
    );
  }
  const paths = alternatives({
    data: validate(data),
    start: "stop",
    end: "fork",
    profile: "standard",
  });
  expect(paths).toHaveLength(4);
  expect(new Set(paths.map((p) => p.legs[0].to.id)).size).toBe(4);
});
test("S2 and S3", () => {
  const a = route(c, "stop", end)!,
    b = route(c, "stop", end, "stepfree")!;
  expect(a.legs.some((l) => l.edge.kind === "stairs")).toBe(true);
  expect(b.legs.some((l) => l.edge.kind === "lift")).toBe(true);
  expect(
    b.legs.every(
      (l) => l.edge.kind !== "stairs" && l.edge.stepFree && l.edge.width! >= 90,
    ),
  ).toBe(true);
  expect(instructions(c, b, true).map((x) => x.label)).toContain(
    "Lift to floor 2",
  );
  expect(route(c, end, end)?.seconds).toBe(0);
});
test.each([undefined, 89])("width %s fails closed", (width) => {
  const cp = demo();
  for (const e of cp.edges) if (e.kind === "lift") e.width = width;
  expect(route(cp, "stop", end, "stepfree")).toBeNull();
});
test("one-way and ramp", () => {
  const cp = demo();
  cp.edges[0].oneWay = true;
  cp.edges[0].kind = "ramp";
  expect(route(cp, "stop", end)).toBeTruthy();
  expect(route(cp, end, "stop")).toBeNull();
});
test("all triples of accessible places on the symmetric fixture obey triangle inequality", () => {
  const ids = c.places.map((p) => p.node!);
  const matrix = ids.map((a) => ids.map((b) => route(c, a, b)!.seconds));
  for (const i of ids.keys())
    for (const j of ids.keys()) {
      expect(matrix[i][j]).toBeCloseTo(matrix[j][i]);
      for (const k of ids.keys())
        expect(matrix[i][k]).toBeLessThanOrEqual(
          matrix[i][j] + matrix[j][k] + 1e-8,
        );
    }
});
test("OSM A → O: connected but not verified step-free", () => {
  const upb = validate(JSON.parse(readFileSync("data/upb.json", "utf8")));
  const id = (code: string) => upb.places.find((p) => p.code === code)!.node!;
  const start = performance.now();
  expect(route(upb, id("A"), id("O"))?.meters).toBeGreaterThan(50);
  expect(performance.now() - start).toBeLessThan(200);
  expect(route(upb, id("A"), id("O"), "stepfree")).toBeNull();
});
test("A* agrees with independent edge relaxation for all linked campus destinations from A", () => {
  const campus = validate(JSON.parse(readFileSync("data/upb.json", "utf8")));
  const start = campus.places.find((p) => p.code === "A")!.node!;
  const best = new Map([[start, 0]]);
  for (let pass = 1; pass < campus.nodes.length; pass++) {
    let changed = false;
    for (const edge of campus.edges) {
      const time =
        edge.length / 1.3 +
        (edge.extra ?? 0) +
        (edge.kind === "lift" ? campus.wait : edge.kind === "door" ? 2 : 0);
      function relax(a: string, b: string) {
        const cost = (best.get(a) ?? Infinity) + time;
        if (cost < (best.get(b) ?? Infinity)) {
          best.set(b, cost);
          changed = true;
        }
      }
      relax(edge.from, edge.to);
      if (!edge.oneWay) relax(edge.to, edge.from);
    }
    if (!changed) break;
  }
  for (const place of campus.places) {
    if (!place.node) continue;
    const result = route(campus, start, place.node);
    expect(result?.seconds).toBeCloseTo(best.get(place.node)!, 7);
  }
});
