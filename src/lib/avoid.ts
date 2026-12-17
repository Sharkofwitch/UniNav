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
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  const valid = new Set<string>([
    ...avoidKinds,
    ...data.edges.map((e) => `edge:${e.id}`),
  ]);
  const rules: Rule[] = [];
  for (const item of parsed) {
    if (!item || !valid.delete(item.target)) continue;
    const { target, expires } = item;
    if (
      expires === null ||
      (Number.isSafeInteger(expires) &&
        expires > now &&
        expires <= now + 26 * 3600000)
    )
      rules.push({ target, expires });
  }
  return rules;
}
export function blocked(edge: Edge, targets: ReadonlySet<string>) {
  return targets.has(edge.kind) || targets.has(`edge:${edge.id}`);
}
