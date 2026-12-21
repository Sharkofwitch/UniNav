import { read } from "./preferences";
import type { Campus } from "./model";
import type { Profile } from "./routing";
import { decodeMap, defaults, type Options } from "./map-options";
import { decodeRules, parseRules, type Rule } from "./avoid";

export type Look = {
  theme: "light" | "dark" | "auto";
  opaque: boolean;
  accent: "blue" | "purple" | "green";
  large: boolean;
  compact?: boolean;
};
export type Personal = Look & {
  version: 1;
  map?: Options;
  avoid?: Rule[];
  campus: string;
  speed: number;
  units?: "m" | "ft";
  liveDuration?: number;
  profile: Profile;
  home: string;
  favorites: string[];
  entries: { id: string; collection: string; note: string }[];
};
export function appearance(value: Look): Look {
  return {
    theme: value.theme,
    opaque: value.opaque,
    accent: value.accent,
    large: value.large,
    compact: value.compact,
  };
}
function validLook(v: Look) {
  return (
    v &&
    ["light", "dark", "auto"].includes(v.theme) &&
    typeof v.opaque === "boolean" &&
    typeof v.large === "boolean" &&
    (v.compact === undefined || typeof v.compact === "boolean") &&
    ["blue", "purple", "green"].includes(v.accent)
  );
}
export function lookLink(hash: string) {
  try {
    if (!hash.startsWith("#look=") || hash.length > 500) return;
    const v = JSON.parse(decodeURIComponent(hash.slice(6)));
    if (validLook(v)) return appearance(v);
  } catch {
    return;
  }
}
export function decodePersonal(
  text: string,
  data: Campus,
  stored = false,
): Personal {
  const v = JSON.parse(text);
  const ids = new Set(data.places.map((p) => p.id));
  const valid = (id: string) => ids.has(id);
  if (
    !validLook(v) ||
    v.version !== 1 ||
    v.campus !== data.id ||
    ![
      "standard",
      "shortest",
      "easy",
      "relaxed",
      "covered",
      "stepfree",
    ].includes(v.profile) ||
    ![0, 0.8, 1, 1.3, 1.6].includes(v.speed) ||
    (v.units !== undefined && !["m", "ft"].includes(v.units)) ||
    (v.liveDuration !== undefined &&
      ![900, 3600, 0, 86400].includes(v.liveDuration)) ||
    (v.home !== "" && !valid(v.home)) ||
    !Array.isArray(v.favorites) ||
    !v.favorites.every(valid) ||
    new Set(v.favorites).size !== v.favorites.length ||
    !Array.isArray(v.entries) ||
    v.entries.length > ids.size
  )
    throw Error("Invalid settings");
  const seen = new Set<string>();
  const entries = v.entries.map(
    ({ id, note, collection }: Personal["entries"][number]) => {
      if (
        !valid(id) ||
        seen.has(id) ||
        typeof note !== "string" ||
        note.length > 500 ||
        typeof collection !== "string" ||
        collection.length > 60
      )
        throw Error("Invalid entry");
      seen.add(id);
      return { id, note, collection };
    },
  );
  const extra: Pick<Personal, "map" | "avoid"> = {};
  if (v.map !== undefined)
    extra.map = decodeMap(v.map, data.provenance === "demo");
  if (v.avoid !== undefined) {
    extra.avoid = decodeRules(data, v.avoid, Date.now(), !stored);
  }
  return {
    ...extra,
    ...appearance(v),
    campus: data.id,
    version: 1,
    speed: v.speed,
    units: v.units,
    liveDuration: v.liveDuration,
    profile: v.profile,
    home: v.home,
    favorites: v.favorites,
    entries,
  };
}
export const personalKey = (data: Campus) => `uninav:personal:${data.id}`;
export function loadPersonal(data: Campus): Personal {
  const demo = data.provenance === "demo";
  let map = defaults,
    avoid: Rule[] = [];
  try {
    map = decodeMap(
      { ...defaults, ...JSON.parse(read(`map:v1:${demo}`)[0] ?? "{}") },
      demo,
    );
  } catch {
    /* Ignore obsolete map preferences. */
  }
  try {
    avoid = parseRules(
      data,
      localStorage.getItem(`uninav:avoid:v1:${data.id}`) ?? "[]",
      Date.now(),
    );
  } catch {
    /* Storage may be unavailable. */
  }
  try {
    const raw = localStorage.getItem(personalKey(data));
    if (raw) return { map, avoid, ...decodePersonal(raw, data, true) };
  } catch {
    /* Corrupt or unavailable storage: fall back to previous preferences. */
  }
  const theme = read("theme")[0];
  return {
    map,
    avoid,
    version: 1,
    campus: data.id,
    theme: theme === "dark" || theme === "light" ? theme : "auto",
    opaque: read("opaque")[0] === "yes",
    accent: "blue",
    large: false,
    profile: "standard",
    speed: 0,
    home: "",
    favorites: [...new Set(read(data.id + "-favorites"))].filter((id) =>
      data.places.some((p) => p.id === id),
    ),
    entries: [],
  };
}
