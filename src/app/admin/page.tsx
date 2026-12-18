"use client";
import { useState, useEffect, useCallback, useMemo } from "react";
import { type Campus, graphCheck } from "@/lib/model";
import { send, upload } from "@/lib/admin-client";
import { serialize, preview } from "@/lib/exchange";
import { PlanEditor } from "@/components/PlanEditor";
import type { Account } from "@/db/admin";
import "./admin.css";

type State = {
  user: Account;
  version: number;
  data: Campus;
  published: Campus;
  history: { id: number; created: string; author: string }[];
  audit: { id: number; actor: string; action: string; created: string }[];
};
const tabs = ["Orte", "Karte", "Rundumblick", "Daten", "Verlauf"];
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
      if (JSON.stringify(prev.get(row.id)) !== JSON.stringify(row))
        changes.push(
          `${labels[key]} ${prev.has(row.id) ? "geändert" : "ergänzt"}: ${describe(row)}`,
        );
      prev.delete(row.id);
    }
    for (const row of prev.values())
      changes.push(`${labels[key]} entfernt: ${describe(row)}`);
  }
  if (
    a.name !== b.name ||
    a.wait !== b.wait ||
    a.zoom !== b.zoom ||
    String(a.center) !== String(b.center)
  )
    changes.push("Campus-Einstellungen");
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
  const [raw, edit] = useState(""),
    [candidate, inspect] = useState<ReturnType<typeof preview>>();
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
    inspect(undefined);
    report("");
  }
  const undo = useCallback(
    (redo = false) => {
      const list = redo ? future : past;
      if (!list.length) return;
      if (redo) {
        back([...past, data]);
        forward(list.slice(0, -1));
      } else {
        forward([...future, data]);
        back(list.slice(0, -1));
      }
      set(list.at(-1)!);
      inspect(undefined);
    },
    [future, past, data],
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
    try {
      inspect(preview(data, format, source));
      report("");
    } catch (e) {
      inspect(undefined);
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
      <div className="workspace">
        <aside className="block">
          <strong>{data.name}</strong>
          <select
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
                    inspect(undefined);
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
              <input
                type="search"
                placeholder="Code oder Name"
                value={filter}
                onChange={(e) => search(e.target.value)}
              />
              {data.places
                .filter((p) =>
                  (p.code + " " + p.name)
                    .toLowerCase()
                    .includes(filter.toLowerCase()),
                )
                .map((p) => {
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
                        onChange={(e) =>
                          update({
                            ...data,
                            places: data.places.map((r) =>
                              r === p ? { ...p, name: e.target.value } : r,
                            ),
                          })
                        }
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
                    </div>
                  );
                })}
              {!data.places.some((p) =>
                (p.code + " " + p.name)
                  .toLowerCase()
                  .includes(filter.toLowerCase()),
              ) && <p>Keine passenden Orte.</p>}
            </section>
          )}
          {tab === "Karte" && !viewer && (
            <PlanEditor
              scope={admin ? undefined : user.scope}
              {...{ data, update, report }}
            />
          )}
          {admin && tab === "Karte" && (
            <details>
              <summary>Zeitweilige Wegsperrung</summary>
              <p>
                Wirksam nach Veröffentlichung und Aktualisierung der Karte.
                Ortszeit dieses Geräts.
              </p>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  const values = new FormData(event.currentTarget);
                  const until = new Date(String(values.get("until"))).getTime();
                  if (!Number.isFinite(until) || until <= Date.now()) {
                    report("Bitte einen zukünftigen Zeitpunkt wählen.");
                    return;
                  }
                  update({
                    ...data,
                    edges: data.edges.map((e) =>
                      e.id === values.get("edge")
                        ? { ...e, closedUntil: until }
                        : e,
                    ),
                  });
                }}
              >
                <label>
                  Abschnitt
                  <select name="edge" required>
                    {data.edges.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.id} · {e.from} → {e.to}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Gesperrt bis
                  <input name="until" type="datetime-local" required />
                </label>
                <button type="submit">Sperrung vormerken</button>
              </form>
              {data.edges
                .filter((e) => e.closedUntil)
                .map((e) => (
                  <button
                    key={e.id}
                    onClick={() => {
                      const next = structuredClone(data);
                      delete next.edges.find((x) => x.id === e.id)!.closedUntil;
                      update(next);
                    }}
                  >
                    {e.id} · {new Date(e.closedUntil!).toLocaleString()} ·
                    Sperrung entfernen
                  </button>
                ))}
            </details>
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
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f || !current) return;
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
                accept=".json,.csv,.geojson"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    if (f.size > 12000000) return report("Maximal 12 MB");
                    check(await f.text(), f.name.split(".").at(-1)!);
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
                    inspect(undefined);
                  }}
                />
              </label>
              <button onClick={() => check(raw, "json")}>JSON prüfen</button>
              {candidate && (
                <>
                  <p>
                    {diff(data, candidate.data).length} Änderungen ·{" "}
                    {candidate.errors.length} Graphfehler
                  </p>
                  <pre className="max-h-80 overflow-auto" tabIndex={0}>
                    {candidate.errors
                      .concat(diff(data, candidate.data))
                      .join("\n")}
                  </pre>
                  <button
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
            {data.places.filter((p) => !p.verified).length} ungeprüft ·{" "}
            {
              data.places.filter((p) => !views.some((v) => v.place === p.id))
                .length
            }{" "}
            ohne Rundumblick
          </p>
          <h3>{changes.length} Änderungen zu Live</h3>
          {changes.slice(0, 25).map((x, i) => (
            <small key={`${i}:${x}`}>{x}</small>
          ))}
        </aside>
      </div>
    </>
  );
}
