import type { Campus, Edge } from "./model";

export const avoidKinds = ["stairs", "lift", "ramp"] as const;
// 0: current trip (memory only), null: until removed, timestamp: local midnight.
export type Rule = { target: string; expires: number | null };
export function midnight(now: number) {
  return new Date(now).setHours(24, 0, 0, 0);
}
export function activeRules(rules: Rule[], now: number) {
  return rules.filter((r) => !r.expires || r.expires > now);
}
export function parseRules(data: Campus, raw: string, now: number): Rule[] {
  return decodeRules(data, JSON.parse(raw), now, false);
}
export function decodeRules(
  data: Campus,
  parsed: unknown,
  now: number,
  strict: boolean,
): Rule[] {
  if (!Array.isArray(parsed)) {
    if (strict) throw Error("Invalid exclusions");
    return [];
  }
  if (!parsed.length) return [];
  const valid = new Set<string>([
    ...avoidKinds,
    ...data.edges.map((e) => `edge:${e.id}`),
    ...data.places.map((p) => `area:${p.id}`),
  ]);
  const rules: Rule[] = [];
  for (const item of parsed) {
    const expires = item?.expires;
    if (
      !item ||
      !(
        expires === null ||
        (Number.isSafeInteger(expires) &&
          expires > 0 &&
          expires <= now + 26 * 3600000)
      ) ||
      !valid.delete(item.target)
    ) {
      if (strict) throw Error("Invalid exclusion");
      continue;
    }
    if (expires === null || expires > now)
      rules.push({ target: item.target, expires });
  }
  return rules;
}
export function blocked(edge: Edge, targets: ReadonlySet<string>) {
  return targets.has(edge.kind) || targets.has(`edge:${edge.id}`);
}

// A disk can intersect a long segment even when both ends are outside it.
export function exclusionsFor(data: Campus, targets: string[]) {
  const excluded = new Set(targets);
  const areas = data.places.filter((p) => excluded.has(`area:${p.id}`));
  if (!areas.length) return excluded;
  const nodes = new Map(data.nodes.map((n) => [n.id, n.position]));
  for (const edge of data.edges) {
    const [x, y] = nodes.get(edge.from)!;
    const [u, v] = nodes.get(edge.to)!;
    const dx = (u - x) * 69000,
      dy = (v - y) * 111200;
    for (const {
      position: [lon, lat],
    } of areas) {
      const a = (lon - x) * 69000,
        b = (lat - y) * 111200;
      const t = Math.max(
        0,
        Math.min(1, (a * dx + b * dy) / (dx * dx + dy * dy || 1)),
      );
      if (Math.hypot(a - t * dx, b - t * dy) <= 25) {
        excluded.add(`edge:${edge.id}`);
        break;
      }
    }
  }
  return excluded;
}
