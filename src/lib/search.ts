import type { Place } from "./model";
export function normalize(value: string, short = false) {
  return value
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(
      /[äöü]/g,
      (c) => (({ ä: "a", ö: "o", ü: "u" })[c] ?? c) + (short ? "" : "e"),
    )
    .replace(/(^|[^0-9])0+(?=\d)/g, "$1")
    .replace(/[^a-z0-9]/g, "");
}
function close(a: string, b: string, k: number) {
  if (Math.abs(a.length - b.length) > k) return false;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1,
      min = i;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const old = row[j];
      row[j] = Math.min(
        prev + Number(a[i - 1] !== b[j - 1]),
        old + 1,
        row[j - 1] + 1,
      );
      prev = old;
      min = Math.min(min, row[j]);
    }
    if (min > k) return false;
  }
  return row[b.length] <= k;
}
const variants = (s: string) => [
  ...new Set([normalize(s), normalize(s, true)]),
];
export function indexPlaces(places: Place[]) {
  return places.map((p) => ({
    id: p.id,
    code: normalize(p.code),
    names: [p.name, p.en, ...(p.aliases ?? [])].flatMap(variants),
    rest: [
      p.category,
      p.building ?? "",
      ...(p.equipment ?? []),
      p.kind === "building"
        ? "Gebäude"
        : p.category === "bus"
          ? "Haltestelle"
          : p.kind === "room"
            ? "Raum"
            : "",
      p.kind,
    ].flatMap(variants),
  }));
}
export type Index = ReturnType<typeof indexPlaces>;
export function find(index: Index, input: string) {
  const q = normalize(input);
  if (!q) return [];
  const buckets: string[][] = [[], [], [], [], []];
  for (const x of index) {
    const score =
      x.code === q
        ? 0
        : x.code.startsWith(q)
          ? 1
          : x.names.some((n) => n.includes(q))
            ? 2
            : x.rest.some((n) => n.includes(q)) || x.code.includes(q)
              ? 3
              : -1;
    if (score !== -1) buckets[score].push(x.id);
  }
  if (
    q.length >= 4 &&
    !buckets[0].length &&
    !buckets[1].length &&
    !buckets[2].length
  ) {
    const k = q.length > 6 ? 2 : 1;
    for (const x of index)
      if (
        close(q, x.code, k) ||
        x.names.some((n) => close(q, n, k)) ||
        x.rest.some((n) => close(q, n, k))
      ) {
        buckets[4].push(x.id);
        if (buckets[4].length === 12) break;
      }
  }
  return [...new Set(buckets.flat())].slice(0, 40);
}
