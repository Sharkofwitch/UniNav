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
test("partial CSV keeps capacity and duplicate GeoJSON IDs reject the entire batch", () => {
  const c = demo();
  const room = c.places.find((p) => p.kind === "room")!;
  room.capacity = 32;
  const csv = `id,code,name,en\n${room.id},${room.code},Labor,Lab`;
  expect(
    preview(c, "csv", csv).data.places.find((p) => p.id === room.id),
  ).toMatchObject({ name: "Labor", capacity: 32 });
  const collection = JSON.parse(serialize(c, "geojson"));
  const item = collection.features[0];
  collection.features = [item, item];
  expect(() => preview(c, "geojson", JSON.stringify(collection))).toThrow(
    /Feature 2.*doppelt/,
  );
  expect(() => preview(c, "csv", csv.replace("name,en", "name,name"))).toThrow(
    /Spalten/,
  );
  expect(() => preview(c, "txt", serialize(c, "json"))).toThrow(/CSV/);
});
