import { test, expect } from "vitest";
import { serialize, preview } from "../../src/lib/exchange";
import { demo } from "../../scripts/demo";
test.each(["json", "geojson", "csv"])(
  "%s preserves quoted room metadata and geometry",
  (format) => {
    const c = demo();
    c.places.find((p) => p.kind === "room")!.name = 'Übung, "Straßenbau"';
    const result = preview(c, format, serialize(c, format));
    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(c);
  },
);
test("CSV reports unknown id without partial writes", () => {
  const c = demo();
  expect(() => preview(c, "csv", "id,name,en,code\nbogus,Test,Test,X")).toThrow(
    /Zeile 2/,
  );
  expect(c).toEqual(demo());
});
