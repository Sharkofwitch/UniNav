import type { Campus, Place, Point } from "@/lib/model";

// Same local projection and origin as scripts/overview.mjs. The simulation
// has no OSM background; draw only its published footprints and floor.
export function PlacePreview({
  data,
  place,
  dark,
}: {
  data: Campus;
  place: Place;
  dark: boolean;
}) {
  const demo = data.provenance === "demo";
  const [lon, lat] = place.position;
  const scale = demo ? 1.2 : 0.72;
  const xy = ([x, y]: Point) =>
    `${(x - lon) * 69000 * scale},${(lat - y) * 111200 * scale}`;
  const shapes = demo
    ? data.places.filter(
        (p) =>
          p.ring &&
          (p.kind === "building" || (place.level && p.level === place.level)),
      )
    : [place];
  return (
    <span
      aria-hidden="true"
      className="place-preview"
      style={
        demo
          ? undefined
          : {
              backgroundImage: `url(/overview-${dark ? "dark" : "light"}.svg)`,
              backgroundSize: `${2000 * scale}px ${1400 * scale}px`,
              backgroundPosition: `calc(50% - ${(lon - 8.771) * 69000 * scale}px) calc(50% + ${(lat - 51.708) * 111200 * scale}px)`,
            }
      }
    >
      <svg width="100%" height="100%">
        <svg x="50%" y="50%" overflow="visible">
          {shapes.map(
            (p) =>
              p.ring && (
                <polygon
                  key={p.id}
                  points={p.ring.map(xy).join(" ")}
                  stroke={p === place ? "var(--accent)" : "var(--muted)"}
                  fill={p === place ? "var(--accent)" : "var(--surface)"}
                  fillOpacity={p === place ? 0.32 : 1}
                />
              ),
          )}
          <circle
            r="6"
            fill="var(--accent)"
            stroke="var(--surface)"
            strokeWidth="2"
          />
        </svg>
      </svg>
    </span>
  );
}
