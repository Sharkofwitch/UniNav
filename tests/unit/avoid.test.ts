import { expect, test } from "vitest";
import { demo } from "../../scripts/demo";
import { compare, type Comparison } from "../../src/lib/routing";
import { activeRules, midnight, parseRules } from "../../src/lib/avoid";

const data = demo();
const request: Comparison = {
  data,
  start: "stop",
  end: "O2.267d",
  profile: "standard",
};
test("the selected stair segment is excluded in either direction and on every alternative", () => {
  const stairs = data.edges.find((e) => e.kind === "stairs")!;
  for (const [start, end] of [
    [request.start, request.end],
    [request.end, request.start],
  ]) {
    const result = compare({
      ...request,
      start,
      end,
      exclude: [`edge:${stairs.id}`],
    });
    expect(result.routes).toHaveLength(1);
    expect(result.routes[0].legs.some((l) => l.edge.kind === "lift")).toBe(
      true,
    );
    expect(result.routes[0].legs.some((l) => l.edge.id === stairs.id)).toBe(
      false,
    );
  }
});
test("personal conflicts never relax the selected profile", () => {
  const accessible: Comparison = {
    ...request,
    profile: "stepfree",
    exclude: ["lift"],
  };
  expect(compare(accessible)).toEqual({ routes: [], conflict: true });
  const unavailable = demo();
  for (const e of unavailable.edges) if (e.kind === "lift") e.width = 75;
  expect(compare({ ...accessible, data: unavailable })).toEqual({
    routes: [],
    conflict: false,
  });
});
test("local midnight expiry and validation of stored campus rules", () => {
  const now = new Date(2026, 11, 17, 23, 59).getTime();
  const expires = midnight(now);
  expect(expires - now).toBe(60000);
  const rules = parseRules(
    data,
    JSON.stringify([
      { target: "lift", expires },
      { target: "lift", expires: null },
      { target: "stairs", expires: null },
      { target: "ramp", expires: 0 },
      { target: "edge:missing", expires: null },
      null,
    ]),
    now,
  );
  expect(rules).toHaveLength(2);
  expect(activeRules(rules, expires)).toEqual([
    { target: "stairs", expires: null },
  ]);
});
