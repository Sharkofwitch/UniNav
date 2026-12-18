"use client";
import { useState } from "react";
import {
  type Campus,
  type Point,
  type Vertex,
  distance,
  simple,
  withinFootprint,
} from "@/lib/model";
import { upload } from "@/lib/admin-client";
type Tool =
  | "Raum"
  | "Tür"
  | "Knoten"
  | "Verbindung"
  | "Passpunkte"
  | "Eckpunkt"
  | "Gebäude"
  | "POI";
type Props = {
  scope?: string;
  data: Campus;
  update: (d: Campus) => void;
  report: (s: string) => void;
};
export function PlanEditor({ data, update, report, scope }: Props) {
  const floors = data.levels.filter(
    (l) => scope === undefined || l.building === scope,
  );
  const [floor, level] = useState(floors[0]?.id ?? "");
  const [tool, choose] = useState<Tool>("Raum");
  const [points, draw] = useState<Point[]>([]);
  const [code, name] = useState("");
  const [selected, select] = useState("");
  const [width, size] = useState(100),
    [free, accessible] = useState(false);
  const [kind, nodeType] = useState<Vertex["kind"]>("hall");
  const [opacity, fade] = useState(0.55);
  const [first, connect] = useState("");
  const [moving, move] = useState("");
  const [image, show] = useState("");
  const [building, focus] = useState(
    data.places.find((p) => p.kind === "building")?.id ?? "",
  );
  const [ordinal, number] = useState(0);
  const l = data.levels.find((x) => x.id === floor);
  const b = data.places.find((p) => p.id === l?.building);
  const center = b?.position ?? data.center;
  const scale = l ? 6 : 0.38;
  const project = ([lon, lat]: Point): Point => [
    300 + (lon - center[0]) * 69000 * scale,
    220 - (lat - center[1]) * 111200 * scale,
  ];
  const inverse = ([x, y]: Point): Point => [
    center[0] + (x - 300) / 69000 / scale,
    center[1] - (y - 220) / 111200 / scale,
  ];
  const meta = {
    updatedAt: new Date().toISOString(),
    verified: false,
    provenance:
      data.provenance === "demo" ? ("demo" as const) : ("manual" as const),
  };
  const rooms = data.places.filter(
    (p) => p.level === floor && p.kind === "room",
  );
  const nodes = data.nodes.filter(
    (n) =>
      n.level === (floor || undefined) ||
      (scope === undefined && n.kind === "entrance" && l?.ordinal === 0),
  );
  const lookup = new Map(nodes.map((n) => [n.id, project(n.position)]));
  const vertex = nodes.find((n) => n.id === moving);
  const linked = vertex && data.places.filter((p) => p.node === vertex.id);
  function relocate(position: Point) {
    if (scope !== undefined || !vertex) return;
    const edges = data.edges.map((edge) => {
      if (edge.from !== vertex.id && edge.to !== vertex.id) return edge;
      const other = data.nodes.find(
        (n) => n.id === (edge.from === vertex.id ? edge.to : edge.from),
      );
      const length =
        other && other.level === vertex.level
          ? Math.max(0.1, distance(position, other.position))
          : edge.length;
      return { ...edge, length, verified: false };
    });
    update({
      ...data,
      edges,
      nodes: data.nodes.map((n) =>
        n === vertex ? { ...n, position, verified: false } : n,
      ),
    });
    move("");
  }
  function click(pos: Point) {
    const p = inverse(pos),
      id = crypto.randomUUID();
    const nearby = nodes.find((n) => distance(p, n.position) < 9 / scale);
    if (vertex) return relocate(p);
    if (scope && (!b?.ring || !withinFootprint(b.ring, p)))
      return report("Punkt innerhalb des zugewiesenen Gebäudes wählen.");
    if (tool === "POI") {
      if (!code.trim()) return report("Name des Orts eingeben.");
      update({
        ...data,
        places: [
          ...data.places,
          {
            ...meta,
            id,
            kind: "poi",
            category: "poi",
            name: code,
            code,
            en: code,
            position: p,
            level: l?.id,
            building: b?.id,
            node: nearby?.id,
          },
        ],
      });
      name("");
      return;
    }
    if (tool === "Raum" || tool === "Gebäude" || tool === "Passpunkte") {
      draw([...points, nearby?.position ?? p]);
      return;
    }
    if (tool === "Verbindung") {
      if (!nearby) return report("Auf einen Knoten tippen.");
      if (!first) {
        connect(nearby.id);
        return;
      }
      const from = data.nodes.find((n) => n.id === first);
      if (!from) {
        connect("");
        return report("Startknoten fehlt. Bitte erneut wählen.");
      }
      if (first === nearby.id)
        return report("Zwei verschiedene Knoten wählen.");
      const vertical =
        from.level !== nearby.level && from.level && nearby.level;
      if (
        vertical &&
        (!["stairs", "lift", "ramp"].includes(from.kind) ||
          nearby.kind !== from.kind)
      )
        return report("Gleiche Übergangsart auf zwei Ebenen wählen.");
      const edgeKind = vertical
        ? (from.kind as "stairs" | "lift" | "ramp")
        : from.kind === "door" || nearby.kind === "door"
          ? ("door" as const)
          : ("hall" as const);
      update({
        ...data,
        edges: [
          ...data.edges,
          {
            ...meta,
            id,
            from: first,
            to: nearby.id,
            length: Math.max(
              distance(from.position, nearby.position),
              vertical ? 4 : 0.1,
            ),
            kind: edgeKind,
            covered: !!floor,
            stepFree: free && edgeKind !== "stairs",
            width,
          },
        ],
      });
      connect("");
      return;
    }
    if (tool === "Eckpunkt") {
      const room = rooms.find((r) => r.id === selected);
      if (!room?.ring) return report("Raum auswählen.");
      const ring = room.ring.slice(0, -1);
      const idx = ring.reduce(
        (a, v, i) => (distance(v, p) < distance(ring[a], p) ? i : a),
        0,
      );
      ring[idx] = p;
      ring.push(ring[0]);
      if (!simple(ring)) return report("Ungültiges Polygon.");
      update({
        ...data,
        places: data.places.map((r) =>
          r === room ? { ...r, ring, verified: false } : r,
        ),
      });
      return;
    }
    if (tool === "Tür" && !rooms.some((r) => r.id === selected))
      return report("Zuerst Raum auswählen.");
    const node: Vertex = {
      ...meta,
      id,
      position: p,
      kind: tool === "Tür" ? "door" : kind,
      level: floor || undefined,
    };
    update({
      ...data,
      nodes: [...data.nodes, node],
      places: data.places.map((r) =>
        tool === "Tür" && r.id === selected ? { ...r, node: id } : r,
      ),
    });
  }
  function finish() {
    if (tool === "Passpunkte") {
      if (!l || !b) return report("Etage auswählen.");
      if (!image || points.length !== 3 || !simple([...points, points[0]]))
        return report("Bild und drei nicht kollineare Punkte erforderlich.");
      const [a, u, v] = points;
      if (
        scope &&
        (!b.ring ||
          !withinFootprint(b.ring, [u[0] + v[0] - a[0], u[1] + v[1] - a[1]]))
      )
        return report("Die vierte Planecke liegt außerhalb des Gebäudes.");
      const controls: [Point, Point][] = points.map((p, i) => [
        [i === 1 ? 1 : 0, i === 2 ? 1 : 0],
        p,
      ]);
      update({
        ...data,
        levels: data.levels.map((a) =>
          a.id === floor ? { ...a, plan: { media: image, controls } } : a,
        ),
      });
      show("");
    } else {
      const ring = [...points, points[0]];
      if (!code.trim() || !simple(ring))
        return report("Code und mindestens drei gültige Punkte erforderlich.");
      const id = crypto.randomUUID();
      const position: Point = [0, 0];
      for (const p of points) {
        position[0] += p[0] / points.length;
        position[1] += p[1] / points.length;
      }
      if (tool === "Gebäude") {
        update({
          ...data,
          places: [
            ...data.places,
            {
              ...meta,
              id,
              kind: "building",
              category: "building",
              code,
              name: code,
              en: code,
              position,
              ring,
            },
          ],
        });
        focus(id);
        name("");
      } else {
        if (!l || !b) return report("Etage auswählen.");
        update({
          ...data,
          places: [
            ...data.places,
            {
              ...meta,
              id,
              kind: "room",
              building: b.id,
              level: floor,
              category: "room",
              code,
              name: code,
              en: code,
              position,
              ring,
            },
          ],
        });
        select(id);
        name("");
        choose("Tür");
      }
    }
    draw([]);
  }
  const [a, u, v] = l?.plan?.controls.map((c) => project(c[1])) ?? [];
  return (
    <section className="block">
      <h2>Grundriss und Wege</h2>
      <select
        aria-label="Etage"
        value={floor}
        onChange={(e) => {
          level(e.target.value);
          move("");
          draw([]);
          select("");
          show("");
          if (tool === "Gebäude") choose("Raum");
        }}
      >
        {scope === undefined && <option value="">Außenbereich</option>}
        {floors.map((l) => (
          <option key={l.id} value={l.id}>
            {data.places.find((p) => p.id === l.building)?.code} · {l.name}
          </option>
        ))}
      </select>
      {scope === undefined && (
        <details>
          <summary>Etagen verwalten</summary>
          <div className="block">
            <select
              aria-label="Gebäude"
              value={building}
              onChange={(e) => focus(e.target.value)}
            >
              {data.places
                .filter((p) => p.kind === "building")
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code}
                  </option>
                ))}
            </select>
            <label>
              Ebenennummer
              <input
                type="number"
                step={1}
                value={ordinal}
                onChange={(e) => number(+e.target.value)}
              />
            </label>
            <button
              disabled={!building || !Number.isInteger(ordinal)}
              onClick={() => {
                if (
                  data.levels.some(
                    (x) => x.building === building && x.ordinal === ordinal,
                  )
                )
                  return report("Etage existiert bereits.");
                const id = crypto.randomUUID();
                update({
                  ...data,
                  levels: [
                    ...data.levels,
                    {
                      ...meta,
                      id,
                      building,
                      ordinal,
                      name: ordinal ? String(ordinal) : "EG",
                    },
                  ],
                });
                level(id);
                choose("Raum");
                draw([]);
              }}
            >
              Etage anlegen
            </button>
            {l && (
              <button
                onClick={() => {
                  if (
                    confirm(
                      "Ausgewählte Etage entfernen? Verbleibende Verweise blockieren die Freigabe.",
                    )
                  ) {
                    update({
                      ...data,
                      levels: data.levels.filter((x) => x !== l),
                    });
                    level("");
                  }
                }}
              >
                Etage entfernen
              </button>
            )}
          </div>
        </details>
      )}
      <div className="chipbar">
        {(
          [
            "Raum",
            "Tür",
            "Knoten",
            "Verbindung",
            "Passpunkte",
            "Eckpunkt",
            "Gebäude",
            "POI",
          ] as const
        )
          .filter((x) => scope === undefined || !["Gebäude", "POI"].includes(x))
          .map((x) => (
            <button
              key={x}
              aria-pressed={x === tool}
              onClick={() => {
                choose(x);
                move("");
                draw([]);
                connect("");
                if (x === "Gebäude") level("");
              }}
            >
              {x}
            </button>
          ))}
      </div>
      {["Raum", "Gebäude", "POI"].includes(tool) && (
        <input
          placeholder={
            tool === "Raum"
              ? "Raumcode"
              : tool === "Gebäude"
                ? "Gebäudecode"
                : "Name des Orts"
          }
          value={code}
          onChange={(e) => name(e.target.value)}
        />
      )}
      {["Tür", "Eckpunkt"].includes(tool) && (
        <>
          <select
            aria-label="Raum"
            value={selected}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">Raum auswählen</option>
            {rooms.map((r) => (
              <option value={r.id} key={r.id}>
                {r.code}
              </option>
            ))}
          </select>
          <p>
            {tool === "Tür"
              ? "Tür setzen, dann über Verbindung ans Netz anschließen."
              : "Tippen verschiebt die nächste Ecke."}
          </p>
        </>
      )}
      {tool === "Knoten" && (
        <select
          value={kind}
          onChange={(e) => nodeType(e.target.value as Vertex["kind"])}
        >
          {[
            "hall",
            "stairs",
            "lift",
            "ramp",
            ...(scope === undefined ? ["entrance", "path"] : []),
          ].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      )}
      {tool === "Passpunkte" && (
        <>
          <label>
            Grundriss hochladen
            <input
              type="file"
              accept="image/png,image/jpeg"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f)
                  try {
                    show(await upload(data.id, "plan", f, scope));
                    draw([]);
                  } catch (e) {
                    report(String(e));
                  }
              }}
            />
          </label>
          {image && (
            <svg viewBox="0 0 600 250">
              <image href={`/api/media/${image}`} width={600} height={250} />
            </svg>
          )}
          <p>
            Bild auf der Karte verankern: oben links, oben rechts, unten links.
          </p>
        </>
      )}
      {tool === "Verbindung" && (
        <>
          <p>
            {first
              ? "Zielknoten wählen, ggf. Etage wechseln."
              : "Startknoten wählen."}
          </p>
          <label>
            Breite cm{" "}
            <input
              type="number"
              value={width}
              onChange={(e) => size(+e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={free}
              onChange={(e) => accessible(e.target.checked)}
            />{" "}
            Stufenlos
          </label>
        </>
      )}
      {l?.plan && (
        <label>
          Deckkraft{" "}
          <input
            type="range"
            min={0}
            max={1}
            step=".05"
            value={opacity}
            onChange={(e) => fade(+e.target.value)}
          />
        </label>
      )}
      <svg
        className="drawing"
        viewBox="0 0 600 440"
        onClick={(e) => {
          const svg = e.currentTarget,
            pt = svg.createSVGPoint();
          pt.x = e.clientX;
          pt.y = e.clientY;
          const { x, y } = pt.matrixTransform(svg.getScreenCTM()!.inverse());
          click([x, y]);
        }}
      >
        {l?.plan && a && u && v && (
          <image
            href={`/api/media/${l.plan.media}`}
            width={1}
            height={1}
            preserveAspectRatio="none"
            opacity={opacity}
            transform={`matrix(${u[0] - a[0]} ${u[1] - a[1]} ${v[0] - a[0]} ${v[1] - a[1]} ${a[0]} ${a[1]})`}
          />
        )}
        {(b
          ? [b, ...rooms]
          : data.places.filter((p) => p.kind === "building")
        ).map((p) => (
          <polygon
            key={p.id}
            points={p.ring?.map(project).join(" ")}
            fill="var(--accent)"
            fillOpacity={p === b ? 0.05 : 0.24}
            stroke="var(--accent)"
          />
        ))}
        {rooms.map((r) => (
          <text
            key={r.id}
            x={project(r.position)[0]}
            y={project(r.position)[1]}
            textAnchor="middle"
            fill="var(--ink)"
          >
            {r.code}
          </text>
        ))}
        {data.edges.map((e) => {
          const a = lookup.get(e.from),
            b = lookup.get(e.to);
          return a && b ? (
            <line
              key={e.id}
              x1={a[0]}
              y1={a[1]}
              x2={b[0]}
              y2={b[1]}
              stroke="var(--accent)"
              strokeWidth={3}
            />
          ) : null;
        })}
        {nodes.map((n) => (
          <circle
            key={n.id}
            cx={project(n.position)[0]}
            cy={project(n.position)[1]}
            r={first === n.id || vertex === n ? 10 : 6}
            fill={n.kind === "door" ? "var(--danger)" : "var(--ink)"}
          >
            <title>
              {n.kind} · {n.id}
            </title>
          </circle>
        ))}
        <polyline
          points={points.map(project).join(" ")}
          fill="none"
          stroke="var(--danger)"
          strokeWidth="2"
        />
        {points.map((p, i) => (
          <circle
            key={i}
            cx={project(p)[0]}
            cy={project(p)[1]}
            r={4}
            fill="var(--danger)"
          />
        ))}
      </svg>
      {scope === undefined && (
        <details
          onToggle={(e) => {
            if (!e.currentTarget.open) move("");
          }}
        >
          <summary>Wegpunkt bearbeiten</summary>
          <label>
            Wegpunkt auf dieser Ebene
            <select
              value={vertex?.id ?? ""}
              onChange={(e) => {
                move(e.target.value);
                connect("");
                draw([]);
              }}
            >
              <option value="">Auswählen</option>
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.id} · {n.kind}
                </option>
              ))}
            </select>
          </label>
          {vertex && (
            <>
              <p>
                Auf die Karte tippen oder Koordinaten eingeben. Auf derselben
                Ebene ersetzt die Luftlinie die bisherigen Abschnittslängen.
                Prüfvermerke der betroffenen Wege entfallen.
              </p>
              <form
                key={vertex.id}
                onSubmit={(event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  relocate([Number(form.get("lon")), Number(form.get("lat"))]);
                }}
              >
                <label>
                  Längengrad
                  <input
                    required
                    name="lon"
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    defaultValue={vertex.position[0]}
                  />
                </label>
                <label>
                  Breitengrad
                  <input
                    required
                    name="lat"
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    defaultValue={vertex.position[1]}
                  />
                </label>
                <button type="submit">Wegpunkt verschieben</button>
              </form>
              {!!linked?.length && (
                <p>
                  Vor dem Entfernen die Zuordnung lösen:{" "}
                  {linked.map((p) => p.code).join(", ")}
                </p>
              )}
              <button
                disabled={!!linked?.length}
                onClick={() => {
                  if (
                    !confirm(
                      `${vertex.id} und alle angeschlossenen Abschnitte entfernen?`,
                    )
                  )
                    return;
                  update({
                    ...data,
                    nodes: data.nodes.filter((n) => n !== vertex),
                    edges: data.edges.filter(
                      (e) => e.from !== vertex.id && e.to !== vertex.id,
                    ),
                  });
                  move("");
                }}
              >
                Wegpunkt entfernen
              </button>
              <button onClick={() => move("")}>Abbrechen</button>
            </>
          )}
        </details>
      )}
      {["Raum", "Passpunkte", "Gebäude"].includes(tool) && (
        <div className="row">
          <button
            disabled={!points.length}
            onClick={() => draw(points.slice(0, -1))}
          >
            Punkt zurück
          </button>
          <button disabled={points.length < 3} onClick={finish}>
            {tool === "Passpunkte" ? "Ausrichten" : "Polygon schließen"}
          </button>
        </div>
      )}
    </section>
  );
}
