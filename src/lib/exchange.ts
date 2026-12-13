import Papa from "papaparse";
import { type Campus, schema, graphCheck } from "./model";
export function serialize(c: Campus, format: string) {
  if (format === "csv")
    return Papa.unparse(
      c.places
        .filter((p) => p.kind === "room")
        .map(({ id, code, name, en, capacity, provenance, verified }) => ({
          id,
          code,
          name,
          en,
          capacity,
          provenance,
          verified,
        })),
      { escapeFormulae: true },
    );
  if (format === "geojson")
    return JSON.stringify({
      type: "FeatureCollection",
      features: c.places.map(({ position, ring, ...p }) => ({
        type: "Feature",
        properties: { ...p, position },
        geometry: ring
          ? { type: "Polygon", coordinates: [ring] }
          : { type: "Point", coordinates: position },
      })),
    });
  return JSON.stringify(c, null, 2);
}
export function preview(c: Campus, format: string, source: string) {
  let next = structuredClone(c);
  if (format === "csv") {
    const parsed = Papa.parse<Record<string, string>>(source, {
      header: true,
      skipEmptyLines: true,
    });
    if (parsed.errors.length)
      throw Error(
        parsed.errors.map((e) => `${e.row}: ${e.message}`).join("; "),
      );
    const seen = new Set();
    for (const [i, row] of parsed.data.entries()) {
      const room = next.places.find(
        (p) => p.id === row.id && p.kind === "room",
      );
      if (!room || seen.has(row.id))
        throw Error(`Zeile ${i + 2}: ID unbekannt oder doppelt`);
      seen.add(row.id);
      Object.assign(room, {
        name: row.name,
        en: row.en,
        code: row.code,
        capacity: row.capacity ? Number(row.capacity) : undefined,
      });
    }
  } else if (format === "geojson") {
    const json = JSON.parse(source);
    if (json.type !== "FeatureCollection" || !Array.isArray(json.features))
      throw Error("FeatureCollection erwartet");
    for (const f of json.features) {
      const p = next.places.find((p) => p.id === f.properties?.id);
      if (!p) throw Error(`Unbekannte ID: ${f.properties?.id}`);
      if (f.geometry.type === "Polygon" && f.geometry.coordinates.length === 1)
        p.ring = f.geometry.coordinates[0];
      else if (f.geometry.type === "Point") p.position = f.geometry.coordinates;
      else throw Error("Point oder einfacher Polygonring erwartet");
    }
  } else next = JSON.parse(source);
  const data = schema.parse(next);
  if (data.id !== c.id || data.provenance !== c.provenance)
    throw Error("Falscher Campus oder Demo-Modus");
  return { data, errors: graphCheck(data) };
}
