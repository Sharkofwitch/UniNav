import { readFileSync, writeFileSync } from "node:fs";
import {
  type Campus,
  type Point,
  type Vertex,
  distance,
  simple,
  validate,
} from "../src/lib/model";
type Element = {
  id: number;
  type: string;
  lon: number;
  lat: number;
  tags?: Record<string, string>;
  nodes?: number[];
};
const { elements }: { elements: Element[] } = JSON.parse(
  readFileSync(process.argv[2], "utf8"),
);
if (!elements?.length) throw Error("Kein OSM-Ausschnitt");
const ns = new Map(
  elements.filter((n) => n.type === "node").map((n) => [n.id, n]),
);
const coord = (n: Element): Point => [n.lon, n.lat];
const meta = {
  provenance: "osm" as const,
  verified: false,
  updatedAt: new Date().toISOString(),
};
const c: Campus = {
  ...meta,
  id: "upb",
  name: "Universität Paderborn",
  center: [8.771, 51.708],
  zoom: 16.5,
  wait: 25,
  levels: [],
  places: [],
  nodes: [],
  edges: [],
};
const vertices = new Map<number, Vertex>();
const background: {
  kind: string;
  points: Point[];
  id: string;
  provenance: string;
  verified: boolean;
  updatedAt: string;
}[] = [];
const links = new Map<string, Set<string>>();
const nid = (n: number) => `n${n}`;
for (const w of elements) {
  const t = w.tags;
  if (!t || w.type !== "way" || !w.nodes?.every((n) => ns.has(n))) continue;
  const points = w.nodes.map((n) => coord(ns.get(n)!));
  const id = `w${w.id}`;
  const kind = t.building
    ? "building"
    : t.highway
      ? "road"
      : t.amenity === "parking"
        ? "parking"
        : t.natural === "water"
          ? "water"
          : ["grass", "forest", "meadow"].includes(t.landuse) ||
              t.natural === "wood"
            ? "green"
            : "";
  if (!kind) continue;
  const path =
    ["footway", "path", "pedestrian", "steps", "living_street"].includes(
      t.highway,
    ) &&
    !["no", "private", "customers"].includes(t.access) &&
    t.foot !== "no" &&
    !t.indoor &&
    !t.area;
  if (
    kind === "road" ||
    (points.length > 3 && distance(points[0], points.at(-1)!) === 0)
  )
    background.push({ ...meta, id, kind: path ? "foot" : kind, points });
  if (path)
    for (const [i, n] of w.nodes.entries()) {
      const key = nid(n),
        tags = ns.get(n)?.tags;
      vertices.set(n, {
        ...meta,
        id: key,
        position: points[i],
        kind:
          tags?.entrance &&
          !["no", "emergency", "exit"].includes(tags.entrance) &&
          !["private", "no"].includes(tags.access)
            ? "entrance"
            : "path",
      });
      if (!links.has(key)) links.set(key, new Set());
      if (!i) continue;
      const from = nid(w.nodes[i - 1]),
        length = distance(points[i - 1], points[i]);
      if (!length) continue;
      links.get(from)!.add(key);
      links.get(key)!.add(from);
      c.edges.push({
        ...meta,
        id: id + "-" + i,
        from,
        to: key,
        length,
        kind: t.highway === "steps" ? "stairs" : "path",
        stepFree: false,
        covered: t.covered === "yes",
      });
    }
  if (
    (kind === "building" || kind === "parking") &&
    t.name &&
    simple(points) &&
    points.length <= 1000
  ) {
    const position: Point = [0, 0];
    for (const p of points) {
      position[0] += p[0] / points.length;
      position[1] += p[1] / points.length;
    }
    c.places.push({
      ...meta,
      id,
      position,
      kind: kind === "building" ? "building" : "poi",
      category: kind,
      code: t.ref || t.name,
      name: t.name,
      en: t["name:en"] || t.name,
      ring: points,
    });
  }
}
let connected = new Set<string>();
const visited = new Set<string>();
for (const v of vertices.values()) {
  if (v.kind !== "entrance" || visited.has(v.id)) continue;
  const group = new Set([v.id]);
  for (const k of group) {
    visited.add(k);
    for (const n of links.get(k)!) group.add(n);
  }
  if (group.size > connected.size) connected = group;
}
c.nodes = [...vertices.values()].filter((n) => connected.has(n.id));
c.edges = c.edges.filter((e) => connected.has(e.from));
const ways = new Map(
  elements.filter((w) => w.type === "way").map((w) => [`w${w.id}`, w]),
);
for (const p of c.places)
  p.node = ways
    .get(p.id)
    ?.nodes?.map((n) => vertices.get(n))
    .find((n) => n?.kind === "entrance" && connected.has(n.id))?.id;
for (const n of ns.values())
  if (n.tags?.highway === "bus_stop" && n.tags.name)
    c.places.push({
      ...meta,
      id: `bus${n.id}`,
      name: n.tags.name,
      en: n.tags.name,
      code: n.tags.name,
      category: "bus",
      kind: "poi",
      position: coord(n),
      node: connected.has(nid(n.id)) ? nid(n.id) : undefined,
    });
validate(c);
if (!c.nodes.length || !c.places.length)
  throw Error("Keine verbundenen Eingänge");
console.log(
  c.places.length,
  c.nodes.length,
  c.edges.length,
  c.places.filter((p) => p.node).map((p) => p.code),
);
writeFileSync("data/upb.json", JSON.stringify(c));
writeFileSync("public/context.json", JSON.stringify(background));
