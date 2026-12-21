"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { LocateFixed, Minus, Plus, MapPinned } from "lucide-react";
import type { Campus, Place, Point } from "@/lib/model";
export type OverviewFrame = {
  pan: Point;
  zoom: number;
  center: Point;
  mapZoom: number;
  backgroundPosition: string;
  backgroundSize: string;
};
export function Overview({
  previous,
  snapshotRef,
  data,
  dark,
  en,
  select,
  open,
  report,
}: {
  previous?: OverviewFrame;
  snapshotRef: RefObject<OverviewFrame | undefined>;
  data: Campus;
  dark: boolean;
  en: boolean;
  select: (p: Place) => void;
  open: (center: Point, zoom: number, gps?: boolean) => void;
  report: (s: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [bounds, resize] = useState([innerWidth, innerHeight]);
  const [panel, setPanel] = useState<DOMRect>();
  const [w, h] = bounds;
  const mobile = w <= 700;
  const [pan, move] = useState<Point>(previous?.pan ?? [0, 0]);
  const [zoom, set] = useState(previous?.zoom ?? 0);
  const scale = 1.18 * 2 ** zoom;
  const x = w / 2 + (mobile ? 0 : 175) + pan[0],
    y = h * (mobile ? 0.29 : 0.5) + pan[1];
  // Match SVG metres to the 512-pixel Mercator world at zoom zero.
  const mapZoom = Math.log2((scale * 69000 * 360) / 512);
  const backgroundPosition = `${x - 1000 * scale}px ${y - 700 * scale}px`;
  const backgroundSize = `${2000 * scale}px ${1400 * scale}px`;
  useLayoutEffect(() => {
    snapshotRef.current = {
      pan,
      zoom,
      mapZoom,
      backgroundPosition,
      backgroundSize,
      center: [
        8.771 + (w / 2 - x) / scale / 69000,
        51.708 + (y - h / 2) / scale / 111200,
      ],
    };
  }, [
    snapshotRef,
    pan,
    zoom,
    mapZoom,
    w,
    h,
    x,
    y,
    scale,
    backgroundPosition,
    backgroundSize,
  ]);
  const drag = useRef<Point | undefined>(undefined);
  const moved = useRef(false);
  useEffect(() => {
    const r = root.current!,
      sheet = document.querySelector(".sheet"),
      observer = new ResizeObserver(() => {
        resize([r.clientWidth, r.clientHeight]);
        setPanel(sheet?.getBoundingClientRect());
      });
    observer.observe(r);
    if (sheet) observer.observe(sheet);
    return () => observer.disconnect();
  }, []);
  const labels: { p: Place; left: number; top: number; size: number }[] = [];
  for (const p of data.places.toSorted(
    (a, b) => a.code.length - b.code.length,
  )) {
    const left = x + (p.position[0] - 8.771) * 69000 * scale,
      top = y - (p.position[1] - 51.708) * 111200 * scale,
      size = Math.max(22, p.code.length * 4.5 + 10);
    if (
      p.code.length > 18 ||
      (dark && p.category === "parking" && zoom <= 0) ||
      left < size ||
      left > w - size ||
      top < 26 ||
      top > h - 35 ||
      (left > w - size - 85 && top < 276) ||
      (mobile && top < 55) ||
      (panel &&
        left - size < panel.right &&
        top + 22 > panel.top &&
        top - 22 < panel.bottom)
    )
      continue;
    if (
      labels.some(
        (l) =>
          Math.abs(l.top - top) < (dark ? 52 : 44) &&
          Math.abs(l.left - left) < l.size + size + (dark ? 8 : 0),
      )
    )
      continue;
    labels.push({ left, top, p, size });
  }
  function change(n: number) {
    const next = Math.max(-0.5, Math.min(2, zoom + n));
    const factor = 2 ** (next - zoom);
    move([pan[0] * factor, pan[1] * factor]);
    set(next);
  }
  return (
    <>
      <div
        className="map overview"
        ref={root}
        style={{
          backgroundImage: `url(/overview-${dark ? "dark" : "light"}.svg)`,
          backgroundPosition,
          backgroundSize,
        }}
        onPointerDown={(e) => {
          moved.current = false;
          drag.current = [e.clientX - pan[0], e.clientY - pan[1]];
          (e.target as Element).setPointerCapture(e.pointerId);
        }}
        onPointerMoveCapture={(e) => {
          if (drag.current && Math.hypot(e.movementX, e.movementY) > 0)
            moved.current = true;
        }}
        onClickCapture={(e) => {
          if (e.detail && moved.current) e.stopPropagation();
        }}
        onPointerMove={(e) => {
          if (drag.current)
            move([
              Math.max(
                -700 * scale,
                Math.min(700 * scale, e.clientX - drag.current[0]),
              ),
              Math.max(
                -420 * scale,
                Math.min(420 * scale, e.clientY - drag.current[1]),
              ),
            ]);
        }}
        onLostPointerCapture={() => {
          drag.current = undefined;
        }}
        onWheel={(e) => change(e.deltaY < 0 ? 0.25 : -0.25)}
        onClick={(e) => {
          if (e.currentTarget !== e.target || moved.current) return;
          const px = e.clientX - x,
            py = e.clientY - y;
          for (const p of data.places) {
            if (!p.ring) continue;
            let inside = false;
            for (let i = 1; i < p.ring.length; i++) {
              const [a, b] = p.ring[i - 1],
                [c, d] = p.ring[i];
              const lat = 51.708 - py / 111200 / scale,
                lon = 8.771 + px / 69000 / scale;
              if (
                b > lat !== d > lat &&
                lon < ((c - a) * (lat - b)) / (d - b) + a
              )
                inside = !inside;
            }
            if (inside) {
              select(p);
              break;
            }
          }
        }}
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {data.places
            .filter((p) => p.ring && p.provenance !== "osm")
            .map((p) => (
              <polygon
                key={p.id}
                fill={dark ? "#45505b" : "#d4d7dc"}
                stroke="var(--muted)"
                points={p
                  .ring!.map(
                    ([lon, lat]) =>
                      `${x + (lon - 8.771) * 69000 * scale},${y - (lat - 51.708) * 111200 * scale}`,
                  )
                  .join(" ")}
              />
            ))}
        </svg>
        {labels.map(({ p, left, top }) => (
          <button
            key={p.id}
            className="maplabel"
            style={
              {
                left,
                top,
                "--label-inset": p.code.length > 5 ? "-5px" : "4px",
              } as React.CSSProperties
            }
            onClick={() => select(p)}
          >
            {p.code}
          </button>
        ))}
      </div>
      <div className="tools glass">
        {(zoom !== 0 || pan[0] !== 0 || pan[1] !== 0) && (
          <button
            aria-label={en ? "Center campus" : "Campus zentrieren"}
            onClick={() => {
              move([0, 0]);
              set(0);
            }}
          >
            <MapPinned />
          </button>
        )}
        <button
          onClick={() =>
            open(
              [
                8.771 - pan[0] / scale / 69000,
                51.708 + pan[1] / scale / 111200,
              ],
              mapZoom,
            )
          }
        >
          3D
        </button>
        <button
          aria-label={en ? "My location" : "Mein Standort"}
          onClick={() => {
            const fail = () =>
              report(
                en
                  ? "Location unavailable. Choose a start manually."
                  : "Standort nicht verfügbar. Wähle den Start manuell.",
              );
            if (!navigator.geolocation) return fail();
            navigator.geolocation.getCurrentPosition(
              ({ coords }) => {
                if (coords.accuracy > 50)
                  return report(
                    en ? "Location too imprecise." : "Standort zu ungenau.",
                  );
                if (
                  Math.abs(coords.longitude - 8.771) > 0.01 ||
                  Math.abs(coords.latitude - 51.708) > 0.005
                )
                  return report(
                    en ? "Outside campus." : "Außerhalb des Campus.",
                  );
                open([coords.longitude, coords.latitude], 18, true);
              },
              fail,
              { timeout: 8000, enableHighAccuracy: true },
            );
          }}
        >
          <LocateFixed />
        </button>
        <button
          aria-label="Zoom +"
          disabled={zoom >= 2}
          onClick={() => change(0.5)}
        >
          <Plus />
        </button>
        <button
          aria-label="Zoom −"
          disabled={zoom <= -0.5}
          onClick={() => change(-0.5)}
        >
          <Minus />
        </button>
      </div>
      <small className="credit">
        <a href="https://www.openstreetmap.org/copyright">
          © OpenStreetMap · ODbL
        </a>
      </small>
    </>
  );
}
