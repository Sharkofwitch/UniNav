import { z } from "zod";
const id = z.string().regex(/^[A-Za-z0-9._:-]{1,100}$/);
const provenance = z.enum(["osm", "official", "manual", "demo"]);
const meta = {
  id,
  provenance,
  originalProvenance: provenance.optional(),
  verified: z.boolean(),
  updatedAt: z.iso.datetime(),
};
const point = z.tuple([
  z.number().min(-180).max(180),
  z.number().min(-90).max(90),
]);
export type Point = z.infer<typeof point>;
export function distance(a: Point, b: Point) {
  return Math.hypot((a[0] - b[0]) * 69000, (a[1] - b[1]) * 111200);
}
function cross(a: Point, b: Point, c: Point) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
// Closed convex demo footprints. The intersection of the interior half-planes
// also keeps segments between accepted points inside the footprint.
export function withinFootprint(ring: Point[], point: Point) {
  let side = 0;
  for (let i = 1; i < ring.length; i++) {
    const sign = Math.sign(cross(ring[i - 1], ring[i], point));
    if (!sign) continue;
    if (side && side !== sign) return false;
    side = sign;
  }
  return side !== 0;
}
export function simple(r: Point[]) {
  if (r.length < 4 || distance(r[0], r.at(-1)!) !== 0) return false;
  let area = 0;
  for (let i = 1; i < r.length; i++) {
    const a = r[i - 1],
      b = r[i];
    if (!distance(a, b)) return false;
    area += cross(r[0], a, b);
    for (let j = i + 2; j < r.length; j++) {
      if (i === 1 && j === r.length - 1) continue;
      const c = r[j - 1],
        d = r[j];
      if (
        [0, 1].some(
          (k) =>
            Math.max(a[k], b[k]) < Math.min(c[k], d[k]) ||
            Math.min(a[k], b[k]) > Math.max(c[k], d[k]),
        )
      )
        continue;
      if (
        cross(a, b, c) * cross(a, b, d) <= 0 &&
        cross(c, d, a) * cross(c, d, b) <= 0
      )
        return false;
    }
  }
  return Math.abs(area) > 1e-12;
}
const text = z.string().trim().min(1).max(180);
const place = z.strictObject({
  ...meta,
  kind: z.enum(["building", "room", "poi"]),
  code: text,
  name: text,
  en: text,
  category: text,
  position: point,
  ring: z
    .array(point)
    .max(1000)
    .refine(simple, "Ungültiges Polygon")
    .optional(),
  building: id.optional(),
  level: id.optional(),
  node: id.optional(),
  height: z.number().positive().optional(),
  capacity: z.int().nonnegative().optional(),
  hours: text.optional(),
  equipment: z.array(text).optional(),
  aliases: z.array(text).optional(),
});
const level = z.strictObject({
  ...meta,
  plan: z
    .strictObject({
      media: id,
      controls: z.array(z.tuple([point, point])).length(3),
    })
    .optional(),
  building: id,
  ordinal: z.int(),
  name: text,
});
const node = z.strictObject({
  ...meta,
  position: point,
  level: id.optional(),
  kind: z.enum(["path", "entrance", "door", "lift", "stairs", "ramp", "hall"]),
});
const edge = z.strictObject({
  ...meta,
  from: id,
  to: id,
  length: z.number().positive(),
  kind: z.enum(["path", "door", "lift", "stairs", "ramp", "hall"]),
  width: z.number().positive().optional(),
  stepFree: z.boolean(),
  covered: z.boolean(),
  oneWay: z.boolean().optional(),
  extra: z.number().nonnegative().optional(),
  closedUntil: z.number().int().positive().max(8640000000000000).optional(),
});
export const schema = z.strictObject({
  ...meta,
  name: text,
  center: point,
  zoom: z.number().min(12).max(21),
  wait: z.number().nonnegative(),
  places: z.array(place),
  levels: z.array(level),
  nodes: z.array(node),
  edges: z.array(edge),
  panoramas: z
    .array(
      z.strictObject({
        ...meta,
        place: id,
        media: id,
        position: point,
        heading: z.number().min(0).max(360),
        links: z.array(
          z.strictObject({
            to: id,
            yaw: z.number().min(-360).max(360),
            pitch: z.number().min(-90).max(90),
          }),
        ),
      }),
    )
    .optional(),
});
export type Campus = z.infer<typeof schema>;
export type Place = z.infer<typeof place>;
export type Vertex = z.infer<typeof node>;
export type Edge = z.infer<typeof edge>;
export function graphCheck(c: Campus) {
  const errors: string[] = [];
  const seen = new Set<string>(),
    codes = new Set<string>();
  for (const rows of [[c], c.places, c.levels, c.nodes, c.edges])
    for (const x of rows) {
      if (seen.has(x.id)) errors.push(`ID doppelt: ${x.id}`);
      seen.add(x.id);
      if (
        (x.provenance === "demo") !== (c.provenance === "demo") ||
        (x.provenance === "demo" && x.verified)
      )
        errors.push(`Demo: ${x.id}`);
    }
  const levels = new Map(c.levels.map((l) => [l.id, l])),
    buildings = new Set(
      c.places.filter((p) => p.kind === "building").map((p) => p.id),
    );
  const nodes = new Map(c.nodes.map((n) => [n.id, n])),
    adj = new Map(c.nodes.map((n) => [n.id, [] as string[]]));
  const ordinals = new Set<string>();
  for (const l of c.levels) {
    const key = `${l.building}:${l.ordinal}`;
    if (ordinals.has(key)) errors.push(`Etage doppelt: ${key}`);
    ordinals.add(key);
    if (l.plan) {
      const [a, b, d] = l.plan.controls;
      if (
        Math.abs(cross(a[1], b[1], d[1])) < 1e-12 ||
        Math.abs(cross(a[0], b[0], d[0])) < 1e-12
      )
        errors.push(`Passpunkte: ${l.id}`);
    }
  }
  for (const n of c.nodes)
    if (n.level && !levels.has(n.level)) errors.push(`Etage: ${n.id}`);
  for (const e of c.edges) {
    const a = nodes.get(e.from),
      b = nodes.get(e.to);
    if (!a || !b || a === b) {
      errors.push(`Kante: ${e.id}`);
      continue;
    }
    if (
      a.level !== b.level &&
      (a.level && b.level
        ? !["lift", "stairs", "ramp"].includes(e.kind) ||
          levels.get(a.level)?.building !== levels.get(b.level)?.building ||
          a.kind !== e.kind ||
          b.kind !== e.kind
        : ![a.kind, b.kind].includes("entrance"))
    )
      errors.push(`Übergang: ${e.id}`);
    adj.get(a.id)!.push(b.id);
    if (!e.oneWay) adj.get(b.id)!.push(a.id);
  }
  const reachable = new Set(
    c.nodes.filter((n) => n.kind === "entrance" && !n.level).map((n) => n.id),
  );
  const weak = new Map(c.nodes.map((n) => [n.id, [...adj.get(n.id)!]]));
  for (const e of c.edges) if (nodes.has(e.from)) weak.get(e.to)?.push(e.from);
  const group = new Set(c.nodes.slice(0, 1).map((n) => n.id));
  for (const k of group) for (const n of weak.get(k)!) group.add(n);
  if (group.size !== c.nodes.length) errors.push("Isolierter Teilgraph");
  for (const key of reachable)
    for (const next of adj.get(key)!) reachable.add(next);
  const connected = new Set([...reachable].map((key) => nodes.get(key)!.level));
  for (const l of c.levels)
    if (!buildings.has(l.building) || !connected.has(l.id))
      errors.push(`Etage nicht verbunden: ${l.id}`);
  for (const p of c.places) {
    if (
      (p.node && !nodes.has(p.node)) ||
      (p.level && !levels.has(p.level)) ||
      (p.building && !buildings.has(p.building))
    )
      errors.push(`Verweis: ${p.id}`);
    if (p.kind !== "poi" && !p.ring) errors.push(`Fläche: ${p.id}`);
    if (p.kind === "room") {
      const key = p.code.toLowerCase().replace(/\s/g, "");
      if (codes.has(key)) errors.push(`Raumcode doppelt: ${p.code}`);
      codes.add(key);
      if (
        !p.level ||
        levels.get(p.level)?.building !== p.building ||
        !p.node ||
        nodes.get(p.node)?.level !== p.level ||
        nodes.get(p.node)?.kind !== "door" ||
        !reachable.has(p.node)
      )
        errors.push(`Raum nicht erreichbar: ${p.code}`);
    }
  }
  for (const n of c.nodes)
    if (!reachable.has(n.id)) errors.push(`Insel: ${n.id}`);
  for (const p of c.panoramas ?? []) {
    if (
      seen.has(p.id) ||
      !c.places.some((x) => x.id === p.place) ||
      new Set(p.links.map((l) => l.to)).size !== p.links.length ||
      p.links.some(
        (l) => l.to === p.id || !c.panoramas?.some((x) => x.id === l.to),
      )
    )
      errors.push(`Panorama: ${p.id}`);
    seen.add(p.id);
    if (
      c.provenance === "demo"
        ? p.provenance !== "demo" || p.verified
        : p.provenance === "demo" || p.media === "demo"
    )
      errors.push(`Demo: ${p.id}`);
  }
  return errors;
}
export function validate(data: unknown) {
  const c = schema.parse(data),
    errors = graphCheck(c);
  if (errors.length) throw Error(errors.join("; "));
  return c;
}
