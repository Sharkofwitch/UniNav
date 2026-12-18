export const defaults = {
  mode: "standard",
  pitch: 0,
  xray: false,
  outer: "#687994",
  inner: "#2385c9",
  outside: 1,
  inside: 2,
  floorWidth: 2,
  floorColor: "#2385c9",
};
export type Options = typeof defaults;

export function decodeMap(raw: unknown, demo: boolean): Options {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw Error("Map");
  const v = raw as Options;
  const color = (x: unknown) =>
    typeof x === "string" && /^#[a-f0-9]{6}$/i.test(x);
  if (
    !["standard", "real", "hybrid"].includes(v.mode) ||
    (demo && v.mode !== "standard") ||
    !color(v.outer) ||
    !color(v.inner) ||
    !color(v.floorColor) ||
    typeof v.xray !== "boolean"
  )
    throw Error("Map");
  for (const k of ["pitch", "outside", "inside", "floorWidth"] as const)
    if (!Number.isInteger(v[k]) || v[k] < 0 || v[k] > (k === "pitch" ? 60 : 5))
      throw Error("Map range");
  return {
    mode: v.mode,
    pitch: v.pitch,
    xray: v.xray,
    outer: v.outer,
    inner: v.inner,
    outside: v.outside,
    inside: v.inside,
    floorWidth: v.floorWidth,
    floorColor: v.floorColor,
  };
}
