import { useRef, useState, useLayoutEffect } from "react";
import { Layers, X } from "lucide-react";
import { read } from "@/lib/preferences";
import heights from "../../data/heights.json";
import type { Place } from "@/lib/model";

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
export function loadMap(demo: boolean): Options {
  try {
    const raw = { ...defaults, ...JSON.parse(read(`map:v1:${demo}`)[0]) };
    const color = (x: unknown) =>
      typeof x === "string" && /^#[a-f0-9]{6}$/i.test(x);
    if (
      !["standard", "real", "hybrid"].includes(raw.mode) ||
      (demo && raw.mode !== "standard") ||
      !color(raw.outer) ||
      !color(raw.inner) ||
      !color(raw.floorColor) ||
      typeof raw.xray !== "boolean"
    )
      return defaults;
    for (const k of ["pitch", "outside", "inside", "floorWidth"])
      if (
        !Number.isInteger(raw[k]) ||
        raw[k] < 0 ||
        raw[k] > (k === "pitch" ? 60 : 5)
      )
        return defaults;
    return { ...defaults, ...raw };
  } catch {
    return defaults;
  }
}
export function height(p: Place) {
  if (p.height) return p.height;
  const entry =
    p.provenance === "osm"
      ? (heights as Record<string, { height?: number; levels?: number }>)[p.id]
      : undefined;
  return entry?.height ?? (entry?.levels ? entry.levels * 3 : 0);
}
export function MapOptions({
  en,
  demo,
  value,
  change,
  place,
}: {
  en: boolean;
  demo: boolean;
  value: Options;
  change: (v: Options) => void;
  place?: Place;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);
  const t = (de: string, eng: string) => (en ? eng : de);
  const name = t("Kartenansicht", "Map view");
  const update = (patch: Partial<Options>) => change({ ...value, ...patch });
  const estimated =
    place &&
    !place.height &&
    place.provenance === "osm" &&
    Object.hasOwn(heights, place.id) &&
    "levels" in heights[place.id as keyof typeof heights];
  return (
    <>
      <button
        className="layers-button"
        aria-label={name}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Layers />
      </button>
      {open && (
        <dialog
          onClose={() => setOpen(false)}
          ref={dialog}
          className="share-sheet map-options"
          aria-label={name}
        >
          <header className="row">
            <h2>{name}</h2>
            <button
              aria-label={t("Schließen", "Close")}
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </header>
          {!demo && (
            <div className="group">
              {["standard", "real", "hybrid"].map((mode, i) => (
                <button
                  key={mode}
                  aria-pressed={mode === value.mode}
                  onClick={() => update({ mode })}
                >
                  {["Standard", t("Luftbild", "Aerial"), "Hybrid"][i]}
                </button>
              ))}
            </div>
          )}
          <label>
            {t("Neigung", "Tilt")} · {value.pitch}°
            <input
              type="range"
              min="0"
              max="60"
              value={value.pitch}
              aria-valuetext={`${value.pitch}°`}
              onChange={(e) => update({ pitch: +e.target.value })}
            />
          </label>
          <label className="row">
            {t("Durchsicht", "X-ray")}
            <input
              type="checkbox"
              checked={value.xray}
              onChange={(e) => update({ xray: e.target.checked })}
            />
          </label>
          {(["outside", "inside", "floorWidth"] as const).map((key) => {
            const label =
              key === "outside"
                ? t("Außenkontur", "Exterior outline")
                : key === "inside"
                  ? t("Innenkontur", "Interior outline")
                  : t("Etagenkontur", "Floor outline");
            const color =
              key === "outside"
                ? "outer"
                : key === "inside"
                  ? "inner"
                  : "floorColor";
            return (
              <div key={key} className="row">
                <label>
                  {label} · {value[key]} px
                  <input
                    type="range"
                    min="0"
                    max="5"
                    value={value[key]}
                    aria-valuetext={`${value[key]} px`}
                    onChange={(e) => update({ [key]: +e.target.value })}
                  />
                </label>
                <input
                  type="color"
                  aria-label={`${label} · ${t("Farbe", "Color")}`}
                  value={value[color]}
                  onChange={(e) => update({ [color]: e.target.value })}
                />
              </div>
            );
          })}
          <small>
            {demo
              ? t(
                  "Fiktive Gebäudehöhen. Kein Luftbild in der Simulation.",
                  "Fictional heights. No aerial imagery in simulation.",
                )
              : t(
                  "Höhen aus OSM oder geschätzt mit 3 m je Etage. Fehlende Höhen bleiben flach. Luftbild: Geobasis NRW · dl-zero-de/2.0.",
                  "OSM heights or estimates at 3 m per floor. Unknown heights stay flat. Imagery: Geobasis NRW · dl-zero-de/2.0.",
                )}
          </small>
          {place?.kind === "building" && (
            <strong>
              {place.code} ·{" "}
              {height(place)
                ? `${height(place)} m · ${estimated ? t("geschätzt", "estimate") : demo ? "Demo" : place.provenance.toUpperCase()}`
                : t("Höhe unbekannt", "Unknown height")}
            </strong>
          )}
          <button onClick={() => change(defaults)}>
            {t("Zurücksetzen", "Reset")}
          </button>
        </dialog>
      )}
    </>
  );
}
