"use client";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { type Campus, type Place, graphCheck } from "@/lib/model";
import { send, upload } from "@/lib/admin-client";
import { serialize, preview } from "@/lib/exchange";
import { PlanEditor } from "@/components/PlanEditor";
import { EdgeEditor } from "@/components/EdgeEditor";
import { feedbackLabels, type Category } from "@/lib/feedback";
import type { Account } from "@/db/admin";
import "./admin.css";

type State = {
  user: Account;
  version: number;
  data: Campus;
  published: Campus;
  feedback?: { category: Category; count: number }[];
  history: { id: number; created: string; author: string }[];
  audit: { id: number; actor: string; action: string; created: string }[];
};
const tabs = ["Orte", "Karte", "Rundumblick", "Daten", "Verlauf"];
const fieldNames: Record<string, string> = {
  code: "Code",
  en: "Englischer Name",
  name: "Name",
  capacity: "Kapazität",
  category: "Kategorie",
  hours: "Öffnungszeiten",
  equipment: "Ausstattung",
  aliases: "Suchbegriffe",
  verified: "Geprüft",
  provenance: "Quelle",
  originalProvenance: "Ursprüngliche Quelle",
  updatedAt: "Aktualisiert",
  level: "Etage",
  building: "Gebäude",
  node: "Anschluss",
  kind: "Art",
  height: "Höhe",
  width: "Breite (cm)",
  stepFree: "Stufenlos",
  covered: "Überdacht",
  length: "Länge",
  oneWay: "Einbahnweg",
  closedUntil: "Gesperrt bis",
  position: "Position",
  ring: "Umriss",
  plan: "Grundriss",
  ordinal: "Etagennummer",
  heading: "Nordoffset",
  place: "Ort",
  links: "Hotspots",
  media: "Medium",
  from: "Von",
  to: "Nach",
  extra: "Zusatzzeit",
  center: "Mittelpunkt",
  zoom: "Zoom",
  wait: "Wartezeit",
};
function fields(before: object, after: object) {
  const prev = new Map(Object.entries(before)),
    next = new Map(Object.entries(after));
  const result: string[] = [];
  for (const key of new Set([...prev.keys(), ...next.keys()])) {
    const show = (v: unknown) =>
      v === undefined
        ? "–"
        : typeof v === "boolean"
          ? v
            ? "ja"
            : "nein"
          : key === "closedUntil" && typeof v === "number"
            ? new Date(v).toISOString()
            : JSON.stringify(v);
    const a = show(prev.get(key)),
      b = show(next.get(key));
    if (a !== b) result.push(`${fieldNames[key] ?? key}: ${a} → ${b}`);
  }
  return result;
}
function diff(a: Campus, b: Campus) {
  const changes: string[] = [];
  const labels = {
    places: "Ort",
    levels: "Etage",
    nodes: "Wegpunkt",
    edges: "Verbindung",
    panoramas: "Panorama",
  };
  for (const key of [
    "places",
    "levels",
    "nodes",
    "edges",
    "panoramas",
  ] as const) {
    const prev = new Map((a[key] ?? []).map((r) => [r.id, r] as const));
    function describe(row: NonNullable<Campus[typeof key]>[number]) {
      if ("code" in row) return `${row.code} · ${row.name}`;
      if ("ordinal" in row) return `${row.building} · ${row.name}`;
      if ("from" in row) return `${row.from} → ${row.to}`;
      if ("place" in row) return row.place;
      return `${row.level ?? "Außenbereich"} · ${row.id}`;
    }
    for (const row of b[key] ?? []) {
      const old = prev.get(row.id);
      if (!old) changes.push(`${labels[key]} ergänzt: ${describe(row)}`);
      else if (old !== row) {
        const detail = fields(old, row);
        if (detail.length)
          changes.push(
            `${labels[key]} geändert: ${describe(row)}\n${detail.join("\n")}`,
          );
      }
      prev.delete(row.id);
    }
    for (const row of prev.values())
      changes.push(`${labels[key]} entfernt: ${describe(row)}`);
  }
  const settings = (c: Campus) => ({
    name: c.name,
    center: c.center,
    wait: c.wait,
    zoom: c.zoom,
    verified: c.verified,
  });
  const detail = fields(settings(a), settings(b));
  if (detail.length) changes.push(`Campus-Einstellungen\n${detail.join("\n")}`);
  return changes;
}
export default function Admin() {
  const [state, set] = useState<State>();
  const [error, report] = useState(""),
    [busy, wait] = useState(false);
  async function action(
    input: Record<string, unknown>,
    campus = state?.data.id ?? "simulation",
  ) {
    if (busy) return;
    wait(true);
    report("");
    try {
      if (input.action === "login") {
        await send(input);
        input = { action: "read" };
      }
      if (input.action === "logout") {
        await send(input);
        set(undefined);
        return;
      }
      set(await send({ ...input, campus }));
    } catch (e) {
      report(String(e));
    } finally {
      wait(false);
    }
  }
  return (
    <main className="admin" aria-busy={busy}>
      {error && (
        <div className="notice glass row" role="alert">
          {error}
          <button onClick={() => report("")}>OK</button>
        </div>
      )}
      {busy && <p role="status">Bitte warten …</p>}
      {state ? (
        <Workspace
          key={`${state.data.id}-${state.version}`}
          {...{ state, action, report, busy }}
        />
      ) : (
        <form
          className="block login"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            void action({
              action: "login",
              name: form.get("name"),
              password: form.get("password"),
            });
          }}
        >
          <h1>UniNav</h1>
          <h2>Verwaltung</h2>
          <label>
            Benutzername
            <input name="name" required autoComplete="username" />
          </label>
          <label>
            Passwort
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
            />
          </label>
          <button className="primary" disabled={busy}>
            Anmelden
          </button>
          <button
            type="button"
            onClick={() => {
              location.href = new URL("/app", location.origin).href;
            }}
          >
            Zur Karte
          </button>
        </form>
      )}
    </main>
  );
}
type Props = {
  state: State;
  action: (input: Record<string, unknown>, campus?: string) => Promise<void>;
  report: (s: string) => void;
  busy: boolean;
};
function Workspace({ state, action, report, busy }: Props) {
  const { user, version, history, audit } = state;
  const admin = user.role === "admin",
    viewer =
      user.role === "viewer" || (!admin && state.data.id !== "simulation");
  const [data, set] = useState(state.data),
    [past, back] = useState<Campus[]>([]),
    [future, forward] = useState<Campus[]>([]);
  const [tab, open] = useState("Orte"),
    [filter, search] = useState("");
  const [uploading, setUploading] = useState(false);
  const [raw, edit] = useState(""),
    [candidate, inspect] = useState<ReturnType<typeof preview>>();
  const importId = useRef(0);
  const proposed = useMemo(
    () => (candidate ? diff(data, candidate.data) : []),
    [data, candidate],
  );
  function invalidate() {
    importId.current++;
    inspect(undefined);
  }
  const [place, select] = useState(data.places[0]?.id ?? "");
  const errors = useMemo(() => graphCheck(data), [data]);
  const changes = useMemo(
    () => diff(state.published, data),
    [data, state.published],
  );
  function update(d: Campus) {
    back([...past.slice(-29), data]);
    forward([]);
    set(d);
    invalidate();
    report("");
  }
  const undo = useCallback(
    (redo = false) => {
      const list = redo ? future : past;
      if (uploading || busy || !list.length) return;
      if (redo) {
        back([...past, data]);
        forward(list.slice(0, -1));
      } else {
        forward([...future, data]);
        back(list.slice(0, -1));
      }
      set(list.at(-1)!);
      importId.current++;
      inspect(undefined);
    },
    [future, past, data, uploading, busy],
  );
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "z" &&
        !(
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement
        )
      ) {
        e.preventDefault();
        undo(e.shiftKey);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [undo]);
  const current = data.places.find((p) => p.id === place);
  const [heading, north] = useState(0);
  const [target, link] = useState("");
  const views = data.panoramas ?? [];
  const [quality, setQuality] = useState("all");
  const panoramas = new Set(views.map((v) => v.place));
  const missing = {
    review: data.places.filter((p) => !p.verified),
    area: data.places.filter((p) => p.kind !== "poi" && !p.ring),
    access: data.places.filter((p) => !p.node),
    panorama: data.places.filter((p) => !panoramas.has(p.id)),
  };
  const groups = [
    ["review", "ungeprüft"],
    ["area", "ohne Umriss"],
    ["access", "ohne Weganschluss"],
    ["panorama", "ohne Rundumblick"],
  ] as const;
  const entries = (
    quality in missing ? missing[quality as keyof typeof missing] : data.places
  ).filter((p) =>
    `${p.code} ${p.name} ${p.en}`.toLowerCase().includes(filter.toLowerCase()),
  );
  function changeView(
    view: (typeof views)[number],
    patch: Partial<typeof view>,
  ) {
    update({
      ...data,
      panoramas: views.map((v) => (v === view ? { ...view, ...patch } : v)),
    });
  }
  function exportData(format: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([serialize(data, format)], { type: "application/octet-stream" }),
    );
    a.download = `${data.id}.${format}`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  function check(source: string, format: string) {
    invalidate();
    try {
      inspect(preview(data, format, source));
      report("");
    } catch (e) {
      report(String(e).slice(0, 800));
    }
  }
  return (
    <>
      <header className="row">
        <h1>UniNav · Verwaltung</h1>
        <span>
          {user.login} · {user.role}
        </span>
        <button disabled={busy} onClick={() => action({ action: "logout" })}>
          Abmelden
        </button>
      </header>
      {uploading && (
        <p role="status">Panorama wird geprüft und hochgeladen …</p>
      )}
      <div className="workspace" inert={uploading || busy}>
        <aside className="block">
          <strong>{data.name}</strong>
          <select
            disabled={uploading}
            aria-label="Campus"
            value={data.id}
            onChange={(e) => {
              if (
                data === state.data ||
                confirm("Lokale Änderungen verwerfen?")
              )
                void action({ action: "read" }, e.target.value);
            }}
          >
            <option value="simulation">Demo</option>
            <option value="upb">Paderborn · OSM</option>
          </select>
          <nav className="admin-strip" aria-label="Bereiche">
            {tabs
              .filter(
                (x) =>
                  admin ||
                  (!viewer && x === "Karte") ||
                  ["Orte", "Verlauf"].includes(x),
              )
              .map((x) => (
                <button
                  key={x}
                  aria-pressed={tab === x}
                  onClick={() => {
                    open(x);
                    invalidate();
                    if (x === "Daten") edit(serialize(data, "json"));
                  }}
                >
                  {x}
                </button>
              ))}
          </nav>
          <div className="admin-strip">
            <small>
              Entwurf v{version} ·{" "}
              {data === state.data ? "Gespeichert" : "Lokal geändert"}
            </small>
            {!viewer && (
              <>
                <button disabled={!past.length} onClick={() => undo()}>
                  Zurück · ⌘Z
                </button>
                <button disabled={!future.length} onClick={() => undo(true)}>
                  Wiederholen · ⇧⌘Z
                </button>
                <button
                  disabled={busy}
                  onClick={() => action({ action: "draft", version, data })}
                >
                  Entwurf speichern
                </button>
              </>
            )}
            {admin && (
              <button
                className="primary"
                disabled={busy || !!errors.length || !changes.length}
                onClick={() => {
                  if (confirm("Diesen Stand veröffentlichen?"))
                    void action({ action: "publish", version, data });
                }}
              >
                Veröffentlichen
              </button>
            )}
          </div>
        </aside>
        <div className="work">
          {data.id === "simulation" && (
            <p className="demo">Demo · Keine echten Campusdaten</p>
          )}
          {tab === "Orte" && (
            <section className="block">
              <h2>Orte</h2>
              {admin && (
                <details>
                  <summary>Campus bearbeiten</summary>
                  <label>
                    Campusname
                    <input
                      value={data.name}
                      onChange={(e) =>
                        update({ ...data, name: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Startzoom (12–21)
                    <input
                      type="number"
                      min={12}
                      max={21}
                      step="any"
                      value={data.zoom || ""}
                      onChange={(e) =>
                        update({ ...data, zoom: Number(e.target.value) })
                      }
                    />
                  </label>
                  <label>
                    Wartezeit am Aufzug (Sekunden)
                    <input
                      type="number"
                      min={0}
                      value={data.wait}
                      onChange={(e) =>
                        update({ ...data, wait: Number(e.target.value) })
                      }
                    />
                  </label>
                </details>
              )}
              <input
                type="search"
                placeholder="Code oder Name"
                value={filter}
                onChange={(e) => search(e.target.value)}
              />
              <label>
                Datenqualität filtern
                <select
                  value={quality}
                  onChange={(e) => setQuality(e.target.value)}
                >
                  <option value="all">Alle Orte ({data.places.length})</option>
                  {groups.map(([key, label]) => (
                    <option key={key} value={key}>
                      {missing[key].length} {label}
                    </option>
                  ))}
                </select>
              </label>
              {entries.map((p) => {
                function change(patch: Partial<Place>) {
                  update({
                    ...data,
                    places: data.places.map((row) =>
                      row === p ? { ...row, ...patch } : row,
                    ),
                  });
                }
                const can =
                  admin ||
                  (!viewer && p.kind === "room" && p.building === user.scope);
                return (
                  <div key={p.id} className="record">
                    <span>
                      <strong>{p.code}</strong>
                      <small>
                        {p.provenance === "demo" ? "Demo" : p.provenance} ·{" "}
                        {p.verified ? "geprüft" : "ungeprüft"}
                      </small>
                    </span>
                    <input
                      aria-label={`Name ${p.id}`}
                      disabled={!can}
                      value={p.name}
                      onChange={(e) => change({ name: e.target.value })}
                    />
                    {admin && (
                      <button
                        onClick={() => {
                          if (confirm(`${p.code} löschen?`))
                            update({
                              ...data,
                              places: data.places.filter((r) => r !== p),
                            });
                        }}
                      >
                        Löschen
                      </button>
                    )}
                    {can && (
                      <details className="place-fields">
                        <summary>Angaben zu {p.code}</summary>
                        <label>
                          Englischer Name
                          <input
                            value={p.en}
                            onChange={(e) => change({ en: e.target.value })}
                          />
                        </label>
                        {p.kind === "room" && (
                          <label>
                            Kapazität
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={p.capacity ?? ""}
                              onChange={(e) =>
                                change({
                                  capacity:
                                    e.target.value === ""
                                      ? undefined
                                      : Number(e.target.value),
                                })
                              }
                            />
                          </label>
                        )}
                        {admin && (
                          <>
                            <label>
                              Ortscode
                              <input
                                value={p.code}
                                onChange={(e) =>
                                  change({ code: e.target.value })
                                }
                              />
                            </label>
                            <label>
                              Kategorie
                              <input
                                value={p.category}
                                onChange={(e) =>
                                  change({ category: e.target.value })
                                }
                              />
                            </label>
                            <label>
                              Wegpunkt-ID{" "}
                              {p.kind === "room"
                                ? "(Tür auf derselben Etage)"
                                : "(optional)"}
                              <input
                                value={p.node ?? ""}
                                onChange={(e) =>
                                  change({ node: e.target.value || undefined })
                                }
                              />
                            </label>
                            <label>
                              Öffnungszeiten
                              <input
                                value={p.hours ?? ""}
                                onChange={(e) =>
                                  change({ hours: e.target.value || undefined })
                                }
                              />
                            </label>
                            <label>
                              Ausstattung (ein Eintrag je Zeile)
                              <textarea
                                value={p.equipment?.join("\n") ?? ""}
                                onChange={(e) =>
                                  change({
                                    equipment: e.target.value
                                      ? e.target.value.split("\n")
                                      : undefined,
                                  })
                                }
                                onBlur={(e) => {
                                  const lines = e.target.value
                                    .split("\n")
                                    .map((line) => line.trim())
                                    .filter(Boolean);
                                  if (lines.join("\n") !== e.target.value)
                                    change({
                                      equipment: lines.length
                                        ? lines
                                        : undefined,
                                    });
                                }}
                              />
                            </label>
                          </>
                        )}
                      </details>
                    )}
                  </div>
                );
              })}
              {!entries.length && <p>Keine passenden Orte.</p>}
            </section>
          )}
          {tab === "Karte" && !viewer && (
            <PlanEditor
              scope={admin ? undefined : user.scope}
              {...{ data, update, report }}
            />
          )}
          {admin && tab === "Karte" && (
            <EdgeEditor {...{ data, update, report }} />
          )}
          {tab === "Rundumblick" && (
            <section className="block">
              <h2>Rundumblick</h2>
              <select
                aria-label="Ort"
                value={place}
                onChange={(e) => select(e.target.value)}
              >
                {data.places.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code}
                  </option>
                ))}
              </select>
              <label>
                Nordoffset (°)
                <input
                  type="number"
                  min={0}
                  max={360}
                  value={heading}
                  onChange={(e) => north(+e.target.value)}
                />
              </label>
              <label>
                Panorama hinzufügen
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  disabled={uploading}
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f || !current) return;
                    setUploading(true);
                    try {
                      const media = await upload(data.id, "panorama", f);
                      update({
                        ...data,
                        panoramas: [
                          ...views,
                          {
                            id: crypto.randomUUID(),
                            place,
                            media,
                            position: current.position,
                            heading,
                            links: [],
                            verified: false,
                            provenance:
                              data.id === "simulation" ? "demo" : "manual",
                            updatedAt: new Date().toISOString(),
                          },
                        ],
                      });
                    } catch (e) {
                      report(String(e));
                    } finally {
                      setUploading(false);
                    }
                  }}
                />
              </label>
              <label>
                Hotspot-Ziel
                <select value={target} onChange={(e) => link(e.target.value)}>
                  <option value="">Auswählen</option>
                  {views.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.place} · {v.id.slice(0, 8)}
                    </option>
                  ))}
                </select>
              </label>
              {!views.length && <p>Noch keine Panoramen.</p>}
              {views.map((v) => (
                <div key={v.id} className="block">
                  <strong>
                    {v.place} · {v.id.slice(0, 8)} · {v.links.length} Links
                  </strong>
                  <a
                    href={
                      v.media === "demo"
                        ? "/demo.webp"
                        : `/api/media/${v.media}?preview`
                    }
                  >
                    Vorschau
                  </a>
                  <details>
                    <summary>Panorama bearbeiten · {v.place}</summary>
                    <label>
                      Nordoffset (°)
                      <input
                        type="number"
                        min={0}
                        max={360}
                        value={v.heading}
                        onChange={(e) =>
                          changeView(v, { heading: Number(e.target.value) })
                        }
                      />
                    </label>
                    {v.links.map((hotspot, i) => (
                      <fieldset key={hotspot.to}>
                        <legend>
                          Ziel:{" "}
                          {views.find((x) => x.id === hotspot.to)?.place ??
                            hotspot.to}
                        </legend>
                        {(["yaw", "pitch"] as const).map((axis) => (
                          <label key={axis}>
                            {axis === "yaw" ? "Richtung (°)" : "Neigung (°)"}
                            <input
                              type="number"
                              min={axis === "yaw" ? -360 : -90}
                              max={axis === "yaw" ? 360 : 90}
                              value={hotspot[axis]}
                              onChange={(e) =>
                                changeView(v, {
                                  links: v.links.map((item, k) =>
                                    k === i
                                      ? {
                                          ...item,
                                          [axis]: Number(e.target.value),
                                        }
                                      : item,
                                  ),
                                })
                              }
                            />
                          </label>
                        ))}
                        <button
                          onClick={() =>
                            changeView(v, {
                              links: v.links.filter((x) => x !== hotspot),
                            })
                          }
                        >
                          Hotspot entfernen
                        </button>
                      </fieldset>
                    ))}
                    <button
                      onClick={() => {
                        if (
                          !confirm(
                            "Panorama mit allen eingehenden Hotspots aus dem Entwurf entfernen? Frühere Revisionen bleiben erhalten.",
                          )
                        )
                          return;
                        if (target === v.id) link("");
                        update({
                          ...data,
                          panoramas: views
                            .filter((x) => x !== v)
                            .map((x) => ({
                              ...x,
                              links: x.links.filter((l) => l.to !== v.id),
                            })),
                        });
                      }}
                    >
                      Panorama entfernen
                    </button>
                  </details>
                  <button
                    disabled={
                      !target ||
                      target === v.id ||
                      v.links.some((l) => l.to === target)
                    }
                    onClick={() =>
                      update({
                        ...data,
                        panoramas: views.map((p) =>
                          p === v
                            ? {
                                ...v,
                                links: [
                                  ...v.links,
                                  { to: target, yaw: heading, pitch: -12 },
                                ],
                              }
                            : p,
                        ),
                      })
                    }
                  >
                    Mit Ziel verbinden
                  </button>
                </div>
              ))}
            </section>
          )}
          {tab === "Daten" && (
            <section className="block">
              <h2>Import und Export</h2>
              <div className="chipbar">
                {["json", "geojson", "csv"].map((x) => (
                  <button key={x} onClick={() => exportData(x)}>
                    ↓ {x}
                  </button>
                ))}
              </div>
              <p>
                JSON: gesamter Campus. GeoJSON: bestehende Geometrien. CSV:
                bestehende Räume anhand der ID.
              </p>
              <input
                type="file"
                aria-label="Campusdatei importieren"
                accept=".json,.csv,.geojson"
                onChange={async (e) => {
                  invalidate();
                  const id = importId.current;
                  const f = e.target.files?.[0];
                  if (f) {
                    if (f.size > 12000000) return report("Maximal 12 MB");
                    try {
                      const text = await f.text();
                      if (id === importId.current)
                        check(text, f.name.split(".").at(-1)!.toLowerCase());
                    } catch {
                      if (id === importId.current)
                        report("Datei konnte nicht gelesen werden.");
                    }
                  }
                }}
              />
              <label>
                Campus-JSON bearbeiten
                <textarea
                  rows={16}
                  value={raw}
                  onChange={(e) => {
                    edit(e.target.value);
                    invalidate();
                  }}
                />
              </label>
              <button onClick={() => check(raw, "json")}>JSON prüfen</button>
              {candidate && (
                <>
                  <p>
                    {proposed.length} Änderungen · {candidate.errors.length}{" "}
                    Graphfehler
                  </p>
                  <pre className="max-h-80 overflow-auto" tabIndex={0}>
                    {candidate.errors.concat(proposed).join("\n")}
                  </pre>
                  <button
                    disabled={!!candidate.errors.length || !proposed.length}
                    onClick={() => {
                      if (confirm("Arbeitskopie ersetzen?")) {
                        update(candidate.data);
                        edit(serialize(candidate.data, "json"));
                      }
                    }}
                  >
                    Arbeitskopie übernehmen
                  </button>
                </>
              )}
            </section>
          )}
          {tab === "Verlauf" && (
            <section className="block">
              {admin && state.feedback && (
                <>
                  <h2>Freiwillige Rückmeldungen</h2>
                  <p>
                    Summen für diesen Campus. Mehrfachmeldungen sind möglich.
                  </p>
                  {state.feedback.length === 0 ? (
                    <p>Noch keine Rückmeldungen.</p>
                  ) : (
                    <ul>
                      {state.feedback.map((row) => (
                        <li key={row.category}>
                          {feedbackLabels[row.category][0]}: {row.count}
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
              <h2>Revisionen</h2>
              {history.map((r) => (
                <div key={r.id} className="row">
                  #{r.id} · {r.author} · {r.created}
                  {admin && (
                    <button
                      onClick={() => {
                        if (
                          confirm(
                            "Entwurf ersetzen und als neue Revision veröffentlichen?",
                          )
                        )
                          void action({
                            action: "rollback",
                            version,
                            revision: r.id,
                          });
                      }}
                    >
                      Wiederherstellen
                    </button>
                  )}
                </div>
              ))}
              {admin && (
                <>
                  <h2>Audit</h2>
                  {audit.map((a) => (
                    <p key={a.id}>
                      {a.created} · {a.actor} · {a.action}
                    </p>
                  ))}
                </>
              )}
            </section>
          )}
        </div>
        <aside className="block">
          <h2>Graph-Check</h2>
          <strong role="status">
            {errors.length ? `${errors.length} Fehler` : "Graph gültig"}
          </strong>
          {errors.slice(0, 10).map((e, i) => (
            <p key={i}>{e}</p>
          ))}
          {errors.length > 10 && (
            <details>
              <summary>{errors.length - 10} weitere Fehler</summary>
              <p className="whitespace-pre-line">
                {errors.slice(10).join("\n")}
              </p>
            </details>
          )}
          <h3>Datenqualität</h3>
          <p>
            {data.places.length} Orte · {data.nodes.length} Knoten ·{" "}
            {data.edges.length} Kanten
          </p>
          <p>
            {groups
              .map(([key, label]) => `${missing[key].length} ${label}`)
              .join(" · ")}
          </p>
          {admin && (
            <details>
              <summary>Medienreferenzen</summary>
              <p>
                {data.levels.filter((l) => !l.plan).length} Etagen ohne
                Grundriss
              </p>
              <ul>
                {data.levels.map(
                  (l) =>
                    l.plan && (
                      <li key={l.id}>
                        Grundriss · {l.id}: <code>{l.plan.media}</code>
                      </li>
                    ),
                )}
                {views.map((v) => (
                  <li key={v.id}>
                    Panorama · {v.place}: <code>{v.media}</code>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <h3>{changes.length} Änderungen zu Live</h3>
          {changes.length > 0 && (
            <details>
              <summary>Alle Änderungen vergleichen</summary>
              <pre className="max-h-80 overflow-auto" tabIndex={0}>
                {changes.join("\n\n")}
              </pre>
            </details>
          )}
        </aside>
      </div>
    </>
  );
}
