"use client";
import {
  Map as GLMap,
  Marker,
  setWorkerUrl,
  type StyleSpecification,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState, useEffectEvent } from "react";
import { Compass, LocateFixed, Minus, Plus } from "lucide-react";
import type { Campus, Place, Point } from "@/lib/model";
import type { Feature, FeatureCollection } from "geojson";
import { height } from "./MapOptions";
import type { Options } from "@/lib/map-options";

type Props = {
  onReady: () => void;
  previous?: import("./Overview").OverviewFrame;
  members: import("@/lib/live").Member[];
  view: Options;
  changeView: (view: Options) => void;
  data: Campus;
  place?: Place;
  floor?: string;
  dark: boolean;
  en: boolean;
  select: (p: Place) => void;
  report: (s: string) => void;
  centerRequest: number;
  lines?: import("@/lib/routing").RouteOverlay;
  pick?: (p: Point) => void;
  initial?: { center: Point; zoom: number; gps?: boolean };
};
type Context = { points: Point[]; kind: string };
function feature(
  points: Point[],
  area: boolean,
  properties: Record<string, string | number>,
): Feature {
  return {
    type: "Feature",
    properties,
    geometry: area
      ? { type: "Polygon", coordinates: [points] }
      : { type: "LineString", coordinates: points },
  };
}
const collection = (features: Feature[]): FeatureCollection => ({
  type: "FeatureCollection",
  features,
});
function style(context: Context[], dark: boolean): StyleSpecification {
  const colors = dark
    ? [
        "#212827",
        "#243e32",
        "#183c53",
        "#36393d",
        "#363f40",
        "#495556",
        "#849595",
        "#45505b",
      ]
    : [
        "#f2f1e9",
        "#cfe6c5",
        "#acdbea",
        "#e1e3e3",
        "#dbdad3",
        "#ffffff",
        "#ffffff",
        "#d4d7dc",
      ];
  const src = collection(
    context.map(({ kind, points }) =>
      feature(points, !["road", "foot"].includes(kind), { kind }),
    ),
  );
  const layers: StyleSpecification["layers"] = [
    {
      id: "land",
      type: "background",
      paint: { "background-color": colors[0] },
    },
  ];
  for (const [i, kind] of ["green", "water", "parking", "building"].entries())
    layers.push({
      id: kind,
      type: "fill",
      source: "context",
      filter: ["==", ["get", "kind"], kind],
      paint: {
        "fill-color": colors[i + 1],
        "fill-outline-color": colors[i + 1],
      },
    });
  for (const [i, kind] of ["road", "foot"].entries())
    layers.push({
      id: kind,
      type: "line",
      source: "context",
      filter: ["==", ["get", "kind"], kind],
      paint: {
        "line-width": [
          "interpolate",
          ["exponential", 2],
          ["zoom"],
          15,
          i ? (dark ? 1.8 : 1.5) : 5,
          19,
          i ? 20 : 70,
        ],
        "line-color": colors[5 + i],
      },
    });
  layers.push(
    {
      id: "floor-footprint",
      type: "fill",
      source: "floor",
      filter: ["==", ["geometry-type"], "Polygon"],
      paint: { "fill-color": dark ? "#343940" : "#fdfdfd" },
    },
    {
      id: "floor-outline",
      type: "line",
      source: "floor",
      filter: ["==", ["geometry-type"], "Polygon"],
      paint: { "line-width": 2, "line-color": dark ? "#7d8999" : "#93a2b5" },
    },
    {
      id: "floor-paths",
      type: "line",
      source: "floor",
      filter: ["==", ["geometry-type"], "LineString"],
      paint: {
        "line-width": 2,
        "line-color": dark ? "#acb9c9" : "#8090a4",
        "line-dasharray": [2, 2],
      },
    },
    {
      id: "outside",
      type: "fill",
      source: "places",
      paint: {
        "fill-color": [
          "case",
          ["==", ["get", "active"], 1],
          dark ? "#145891" : "#add3ff",
          colors[7],
        ],
        "fill-outline-color": dark ? "#677584" : "#aeb4bb",
      },
    },
    ...(["exterior", "interior"] as const).map((id) => ({
      id,
      type: "line" as const,
      source: "places",
      filter: ["==", "indoor", Number(id === "interior")] as [
        "==",
        string,
        number,
      ],
      paint: { "line-width": 1, "line-color": "#687994" },
    })),
    {
      id: "dimension",
      type: "fill-extrusion",
      source: "places",
      paint: {
        "fill-extrusion-height": ["get", "height"],
        "fill-extrusion-color": colors[7],
        "fill-extrusion-opacity": 0,
      },
    },
    {
      id: "alternative",
      type: "line",
      source: "route",
      filter: ["==", "active", 0],
      paint: {
        "line-width": 6,
        "line-color": dark ? "#d1b4ff" : "#7145a8",
        "line-dasharray": [2, 1],
      },
    },
    {
      id: "route-halo",
      filter: ["==", "active", 1],
      type: "line",
      source: "route",
      paint: { "line-width": 10, "line-color": "#fff" },
    },
    {
      id: "route",
      filter: ["==", "active", 1],
      type: "line",
      source: "route",
      paint: { "line-width": 6, "line-color": "#086ae5" },
      layout: { "line-join": "round", "line-cap": "round" },
    },
  );
  return {
    version: 8,
    sources: {
      context: { type: "geojson", data: src },
      floor: { type: "geojson", data: collection([]) },
      places: { type: "geojson", data: collection([]) },
      route: { type: "geojson", data: collection([]) },
    },
    layers,
  };
}
export default function CampusMap(props: Props) {
  const { data, place, floor, dark, en, lines, pick, select, onReady } = props;
  const focus = lines?.focus;
  const container = useRef<HTMLDivElement>(null);
  const [map, ready] = useState<GLMap>();
  useEffect(() => {
    if (!map) return;
    const markers: Marker[] = [];
    for (const m of props.members) {
      const point =
        m.point ?? data.places.find((p) => p.id === m.place)?.position;
      if (!point) continue;
      const element = document.createElement("span");
      element.className = "member-pin";
      element.textContent = `${m.name} · ${new Date(m.at).toLocaleTimeString()}`;
      markers.push(
        new Marker({ element, anchor: "bottom", offset: [0, -22] })
          .setLngLat(point)
          .addTo(map),
      );
    }
    return () => {
      markers.forEach((m) => m.remove());
    };
  }, [map, data, props.members]);
  useEffect(() => {
    if (!focus || !map) return;
    const marker = new Marker({ color: "#086ae5" }).setLngLat(focus).addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, focus]);
  const [bearing, setBearing] = useState(0);
  const initial = props.initial;
  const [entry] = useState(props.previous);
  const [initialDark] = useState(dark);
  const { view } = props;
  const [gps, position] = useState<Point | undefined>(
    initial?.gps ? initial.center : undefined,
  );
  const demo = data.provenance === "demo";
  const unavailable = useEffectEvent(() =>
    props.report(
      props.en
        ? "Map unavailable. Use search."
        : "Karte nicht verfügbar. Nutze die Suche.",
    ),
  );
  const clicked = useEffectEvent(
    (id: string | undefined, p: Point, index?: number) => {
      if (props.pick) return props.pick(p);
      if (index !== undefined && lines?.choose) return lines.choose(index);
      const item = data.places.find((a) => a.id === id);
      if (item) props.select(item);
    },
  );
  useEffect(() => {
    let instance: GLMap | undefined;
    const ac = new AbortController();
    async function init() {
      let context: Context[] = [];
      if (!demo) {
        const res = await fetch("/context.json", { signal: ac.signal });
        if (!res.ok) throw Error("OSM");
        context = await res.json();
      } else {
        const nodes = new Map(data.nodes.map((n) => [n.id, n.position]));
        context = data.edges
          .filter((e) => e.kind === "path")
          .map((e) => ({
            kind: "foot",
            points: [nodes.get(e.from)!, nodes.get(e.to)!],
          }));
      }
      if (ac.signal.aborted) return;
      setWorkerUrl("/maplibre-gl-worker.mjs");
      const m = (instance = new GLMap({
        container: container.current!,
        style: style(context, initialDark),
        center: entry?.center ?? data.center,
        zoom: entry?.mapZoom ?? data.zoom,
        minZoom: 14,
        maxZoom: 21,
        attributionControl: false,
      }));
      m.on("error", () => unavailable());
      m.on("load", () => {
        if (ac.signal.aborted) return;
        ready(m);
        onReady();
      });
      m.on("rotate", () => setBearing(Math.round(m.getBearing())));
      m.on("click", (e) =>
        clicked(
          m.queryRenderedFeatures(e.point, { layers: ["outside"] })[0]
            ?.properties?.id,
          [e.lngLat.lng, e.lngLat.lat],
          m.queryRenderedFeatures(e.point, {
            layers: ["route", "alternative"],
          })[0]?.properties?.index,
        ),
      );
    }
    init().catch(() => {
      if (!ac.signal.aborted) unavailable();
    });
    return () => {
      ac.abort();
      instance?.remove();
    };
  }, [data, initialDark, demo, entry, onReady]);
  // Keep the camera, sources and canvas alive when the system theme changes.
  useEffect(() => {
    if (!map?.getStyle()) return;
    for (const layer of style([], dark).layers) {
      if (layer.type === "background")
        map.setPaintProperty(
          layer.id,
          "background-color",
          layer.paint?.["background-color"],
        );
      if (layer.type === "fill") {
        map.setPaintProperty(
          layer.id,
          "fill-color",
          layer.paint?.["fill-color"],
        );
        if (layer.paint?.["fill-outline-color"])
          map.setPaintProperty(
            layer.id,
            "fill-outline-color",
            layer.paint["fill-outline-color"],
          );
      }
      if (layer.type === "fill-extrusion")
        map.setPaintProperty(
          layer.id,
          "fill-extrusion-color",
          layer.paint?.["fill-extrusion-color"],
        );
      if (
        layer.type === "line" &&
        ["foot", "road", "floor-paths", "alternative"].includes(layer.id)
      ) {
        map.setPaintProperty(
          layer.id,
          "line-color",
          layer.paint?.["line-color"],
        );
        if (layer.id === "foot")
          map.setPaintProperty(
            layer.id,
            "line-width",
            layer.paint?.["line-width"],
          );
      }
    }
    if (map.getLayer("aerial"))
      map.setPaintProperty("aerial", "raster-brightness-max", dark ? 0.64 : 1);
  }, [map, dark]);
  useEffect(() => {
    if (!map || !map.getContainer().isConnected || !map.getStyle()) return;
    const building = floor && data.levels.find((l) => l.id === floor)?.building;
    const plan: Feature[] = [];
    if (building) {
      const ring = data.places.find((p) => p.id === building)?.ring;
      if (ring) plan.push(feature(ring, true, {}));
      const nodes = new Map(data.nodes.map((n) => [n.id, n]));
      for (const edge of data.edges) {
        const from = nodes.get(edge.from)!,
          to = nodes.get(edge.to)!;
        if (from.level === floor && to.level === floor)
          plan.push(feature([from.position, to.position], false, {}));
      }
    }
    map
      .getSource<import("maplibre-gl").GeoJSONSource>("floor")
      ?.setData(collection(plan));
    const visible = data.places.filter((p) =>
      p.kind !== "room" ? p.id !== building : p.level === floor,
    );
    map.getSource<import("maplibre-gl").GeoJSONSource>("places")?.setData(
      collection(
        visible
          .filter((p) => p.ring)
          .map((p) =>
            feature(p.ring!, true, {
              id: p.id,
              active: Number(place?.id === p.id),
              height: height(p),
              indoor: Number(p.kind === "room"),
            }),
          ),
      ),
    );
    const markers: Marker[] = [];
    const labels = visible
      .sort(
        (a, b) =>
          Number(b.id === place?.id) - Number(a.id === place?.id) ||
          a.code.length - b.code.length,
      )
      .map((p) => {
        const el = document.createElement("button");
        el.className = "maplabel" + (place?.id === p.id ? " selected" : "");
        el.textContent = p.code;
        el.title = en ? p.en : p.name;
        el.onclick = (e) => {
          e.stopPropagation();
          select(p);
        };
        markers.push(
          new Marker({ element: el }).setLngLat(p.position).addTo(map),
        );
        return { p, el };
      });
    const sheet = document.querySelector(".stage .sheet");
    let panel = sheet?.getBoundingClientRect();
    const layout = () => {
      const used: { x: number; y: number; w: number }[] = [];
      for (const { p, el } of labels) {
        const { x, y } = map.project(p.position),
          w = Math.max(22, Math.min(p.code.length * 4.5 + 10, 85));
        const hide =
          !!pick ||
          x < w ||
          y < 22 ||
          x > innerWidth - w ||
          y > innerHeight - 22 ||
          (p.id !== place?.id &&
            ((panel &&
              x - w < panel.right &&
              x + w > panel.left &&
              y + 22 > panel.top &&
              y - 22 < panel.bottom) ||
              (p.code.length > 16 && map.getZoom() < 17) ||
              (dark && p.category === "parking" && map.getZoom() < 16) ||
              (x + w > innerWidth - 76 && y < 270) ||
              used.some(
                (a) =>
                  Math.abs(a.y - y) < (dark ? 52 : 44) &&
                  Math.abs(a.x - x) < w + a.w + (dark ? 8 : 0),
              )));
        el.style.display = hide ? "none" : "flex";
        if (!hide) used.push({ x, y, w });
      }
    };
    layout();
    const resize = new ResizeObserver(() => {
      panel = sheet?.getBoundingClientRect();
      layout();
    });
    if (sheet) resize.observe(sheet);
    map.on("move", layout);
    if (demo)
      for (const n of data.nodes.filter(
        (n) =>
          n.kind === "entrance" ||
          (floor && n.level === floor && n.kind !== "hall"),
      )) {
        const el = document.createElement("span");
        el.className = "node";
        el.textContent = {
          stairs: "▟",
          lift: "↕",
          door: "•",
          entrance: "▴",
          path: "",
          hall: "",
          ramp: "/",
        }[n.kind];
        el.title = en
          ? n.kind
          : {
              stairs: "Treppe",
              lift: "Aufzug",
              door: "Tür",
              entrance: "Eingang",
              path: "Weg",
              hall: "Flur",
              ramp: "Rampe",
            }[n.kind];
        const transition = lines?.transitions?.find((t) => t.node === n.id);
        if (transition) {
          el.classList.add("transition-node");
          el.textContent = `${transition.from} ${transition.to > transition.from ? "↑" : "↓"} ${transition.to}`;
          el.title += ` · ${en ? "Floor" : "Etage"} ${transition.from} → ${transition.to}`;
          el.setAttribute("role", "img");
          el.setAttribute("aria-label", el.title);
        }
        markers.push(
          new Marker({ element: el }).setLngLat(n.position).addTo(map),
        );
      }
    if (gps)
      markers.push(new Marker({ color: "#007aff" }).setLngLat(gps).addTo(map));
    return () => {
      map.off("move", layout);
      resize.disconnect();
      markers.forEach((m) => m.remove());
    };
  }, [
    map,
    data,
    place,
    floor,
    demo,
    dark,
    en,
    gps,
    pick,
    select,
    lines?.transitions,
  ]);
  useEffect(() => {
    if (!map?.getStyle()) return;
    map
      .getSource<import("maplibre-gl").GeoJSONSource>("route")
      ?.setData(
        collection(
          (lines?.segments ?? []).map(({ points, index, active }) =>
            feature(points, false, { index, active: Number(active) }),
          ),
        ),
      );
  }, [map, lines]);
  useEffect(() => {
    if (!map?.getStyle()) return;
    const aerial = !demo && view.mode !== "standard";
    if (aerial && !map.getSource("dop")) {
      map.addSource("dop", {
        type: "image",
        url: "/campus-dop.jpg",
        coordinates: [
          [8.763, 51.711],
          [8.781, 51.711],
          [8.781, 51.703],
          [8.763, 51.703],
        ],
      });
      map.addLayer(
        {
          id: "aerial",
          type: "raster",
          source: "dop",
          paint: {
            "raster-fade-duration": 0,
            "raster-brightness-max": dark ? 0.64 : 1,
          },
        },
        "road",
      );
    }
    if (map.getLayer("aerial"))
      map.setLayoutProperty(
        "aerial",
        "visibility",
        aerial ? "visible" : "none",
      );
    for (const id of ["road", "foot"])
      map.setPaintProperty(
        id,
        "line-opacity",
        view.mode === "real" ? 0 : aerial ? 0.55 : 1,
      );
    map.setPaintProperty(
      "outside",
      "fill-opacity",
      view.xray ? 0.13 : aerial ? 0.18 : 1,
    );
    map.setPaintProperty(
      "floor-footprint",
      "fill-opacity",
      view.xray ? 0.25 : 1,
    );
    for (const [id, color, width] of [
      ["exterior", view.outer, view.outside],
      ["interior", view.inner, view.inside],
      ["floor-outline", view.floorColor, view.floorWidth],
    ] as const) {
      map.setPaintProperty(id, "line-color", color);
      map.setPaintProperty(
        id,
        "line-width",
        id === "exterior" && view.mode === "real" ? 0 : width,
      );
    }
    map.setPaintProperty(
      "dimension",
      "fill-extrusion-opacity",
      view.pitch ? (view.xray ? 0.18 : 0.75) : 0,
    );
    map.easeTo({
      pitch: view.pitch,
      duration: 0,
    });
  }, [map, view, demo, dark]);
  useEffect(() => {
    if (!map?.getStyle()) return;
    const mobile = innerWidth <= 700;
    const offset: [number, number] = mobile
      ? [0, -innerHeight * 0.21]
      : [175, 0];
    if (lines?.focus) {
      map.easeTo({
        center: lines.focus,
        offset,
        zoom: 19,
        duration: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 0
          : 280,
      });
    } else if (lines?.segments.length) {
      const xy = lines.segments.flatMap((s) => s.points);
      if (place && place.level === floor) xy.push(place.position);
      const x = xy.map((p) => p[0]),
        y = xy.map((p) => p[1]);
      map.fitBounds(
        [
          [Math.min(...x), Math.min(...y)],
          [Math.max(...x), Math.max(...y)],
        ],
        {
          maxZoom: 19,
          padding: {
            left: mobile ? 48 : Math.min(innerWidth * 0.5, 440),
            right: 120,
            top: mobile ? Math.min(96, innerHeight * 0.19) : 88,
            bottom: mobile
              ? innerHeight * 0.48 + Math.min(44, innerHeight * 0.12)
              : 60,
          },
          duration: 0,
        },
      );
    } else {
      const frame =
        demo && place?.kind === "room" && floor === place.level
          ? data.places.find((p) => p.id === place.building)
          : undefined;
      map.easeTo({
        center:
          frame?.position ?? place?.position ?? initial?.center ?? data.center,
        offset,
        duration:
          place && !matchMedia("(prefers-reduced-motion: reduce)").matches
            ? 380
            : 0,
        zoom:
          frame && innerWidth < 360
            ? 17.7
            : place
              ? 18
              : (initial?.zoom ?? data.zoom),
      });
    }
  }, [map, place, floor, data, demo, lines, initial, props.centerRequest]);
  function locate() {
    const fail = () =>
      props.report(
        en
          ? "Location unavailable. Choose a start manually."
          : "Standort nicht verfügbar. Wähle den Start manuell.",
      );
    if (!navigator.geolocation) return fail();
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (coords.accuracy > 50)
          return props.report(
            en
              ? "Location too imprecise."
              : "Standort zu ungenau. Bitte Start auswählen.",
          );
        const p: Point = [coords.longitude, coords.latitude];
        if (
          Math.abs(p[0] - data.center[0]) > 0.01 ||
          Math.abs(p[1] - data.center[1]) > 0.005
        )
          return props.report(en ? "Outside campus." : "Außerhalb des Campus.");
        position(p);
        map?.easeTo({ center: p, zoom: 18 });
      },
      fail,
      { timeout: 8000, enableHighAccuracy: true },
    );
  }
  return (
    <>
      <div
        className="map"
        ref={container}
        aria-label={en ? "Campus map" : "Campuskarte"}
      />
      <div className="tools glass">
        {bearing !== 0 && (
          <button
            aria-label={en ? "North" : "Norden"}
            onClick={() => map?.resetNorth()}
          >
            <Compass style={{ transform: `rotate(${-bearing}deg)` }} />
          </button>
        )}
        <button
          onClick={() =>
            props.changeView({ ...view, pitch: view.pitch ? 0 : 52 })
          }
        >
          {view.pitch ? "2D" : "3D"}
        </button>
        {!demo && (
          <button
            aria-label={en ? "My location" : "Mein Standort"}
            onClick={locate}
          >
            <LocateFixed />
          </button>
        )}
        <button aria-label="Zoom +" onClick={() => map?.zoomIn()}>
          <Plus />
        </button>
        <button aria-label="Zoom −" onClick={() => map?.zoomOut()}>
          <Minus />
        </button>
      </div>
      <small className="credit">
        {view.mode !== "standard" && "Geobasis NRW · "}
        {!demo && (
          <>
            <a href="https://www.openstreetmap.org/copyright">
              © OpenStreetMap · ODbL
            </a>{" "}
            ·{" "}
          </>
        )}
        MapLibre
      </small>
    </>
  );
}
