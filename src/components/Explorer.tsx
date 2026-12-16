"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState, useRef, useMemo } from "react";
import { find, type Index } from "@/lib/search";
import { read, store } from "@/lib/preferences";
import {
  Building2,
  Bus,
  DoorOpen,
  MapPin,
  MapPinned,
  Search,
  X,
  Sun,
  Moon,
  Monitor,
  Languages,
} from "lucide-react";
import { Share } from "@/components/Share";
import { Offline } from "@/components/Offline";
import { Overview } from "@/components/Overview";
import { Boundary } from "@/components/Boundary";
import { Sheet } from "@/components/Sheet";
import type { Campus, Place, Point } from "@/lib/model";
import { Directions } from "@/components/Directions";
const CampusMap = dynamic(() => import("@/components/CampusMap"), {
  ssr: false,
});
const Tour = dynamic(() => import("@/components/Tour"), { ssr: false });
type Snapshot = { data: Campus; revision: number; index: Index };
export default function Home({ children }: { children: React.ReactNode }) {
  const [snapshot, load] = useState<Snapshot>(),
    [error, fail] = useState(false);
  useEffect(() => {
    const ac = new AbortController();
    const demo = new URLSearchParams(location.search).has("demo");
    const frame = requestAnimationFrame(() => {
      fetch("/api/campus" + (demo ? "?demo" : ""), { signal: ac.signal })
        .then((r) => {
          if (!r.ok) throw Error("Campus");
          return r.json();
        })
        .then(load)
        .catch(() => {
          if (!ac.signal.aborted) fail(true);
        });
    });
    return () => {
      cancelAnimationFrame(frame);
      ac.abort();
    };
  }, []);
  if (!snapshot)
    return error ? (
      <main className="block">
        <h1>UniNav</h1>
        <p role="alert">Campusdaten nicht verfügbar · Campus unavailable</p>
        <button onClick={() => location.reload()}>
          Erneut versuchen · Retry
        </button>
        <a href="https://www.uni-paderborn.de/universitaet/anreise-lageplan">
          Offizieller Lageplan
        </a>
      </main>
    ) : (
      children
    );
  return <Explorer {...snapshot} />;
}
function Explorer({ data, revision, index }: Snapshot) {
  const demo = data.provenance === "demo";
  const [initial, open] = useState<{
    center: Point;
    zoom: number;
    gps?: boolean;
  }>();
  const [en, language] = useState(() =>
    (read("language")[0] ?? navigator.language).startsWith("en"),
  );
  const [saved, save] = useState(() => read(data.id + "-favorites"));
  const [recent, remember] = useState(() => read(data.id + "-recent"));
  const [cursor, move] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const tourTrigger = useRef<HTMLButtonElement>(null);
  const places = useMemo(
    () => new Map(data.places.map((p) => [p.id, p])),
    [data],
  );
  const lookup = (ids: string[]) => ids.flatMap((id) => places.get(id) ?? []);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        ((e.metaKey || e.ctrlKey) && e.key === "k") ||
        (e.key === "/" && !(e.target instanceof HTMLInputElement))
      ) {
        e.preventDefault();
        input.current?.focus();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const [theme, mode] = useState<"light" | "dark" | "auto">(() => {
    const saved = read("theme")[0];
    return saved === "light" || saved === "dark" ? saved : "auto";
  });
  useEffect(() => {
    store("theme", [theme]);
  }, [theme]);
  const [night, system] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const [query, search] = useState("");
  const [opaque, setOpaque] = useState(() => read("opaque")[0] === "yes");
  const [routing, plan] = useState(location.pathname === "/route");
  const [picking, pick] = useState(false);
  const [point, setPoint] = useState<Point>();
  const [lines, draw] = useState<Point[][]>();
  const [tour, show] = useState(false);
  const [place, choose] = useState(() => {
    const [, kind, key] = location.pathname.split("/");
    if (kind === "route")
      return places.get(new URLSearchParams(location.search).get("to") ?? "");
    return data.places.find((p) =>
      kind === "r"
        ? p.kind === "room" && encodeURIComponent(p.code) === key
        : p.id === key,
    );
  });
  const [floor, level] = useState(place?.level);
  const [size, setSize] = useState(
    place || demo || location.pathname !== "/" ? 1 : 0,
  );
  const [message, report] = useState(() =>
    location.pathname !== "/" && !place
      ? en
        ? "Unknown destination. Try a search."
        : "Ziel nicht gefunden. Nutze die Suche."
      : "",
  );
  const mapStatus = useCallback((text: string) => {
    report(text);
    if (text) setSize((current) => Math.max(1, current));
  }, []);
  const stop = useCallback(() => {
    plan(false);
    pick(false);
    setPoint(undefined);
    report("");
  }, []);
  const pano = data.panoramas?.find((p) => p.place === place?.id);
  const selectedBuilding =
    place?.kind === "building" ? place.id : place?.building;
  const levels = data.levels.filter((l) => l.building === selectedBuilding);
  const select = useCallback(
    (p: Place) => {
      stop();
      const ids = [
        p.id,
        ...read(data.id + "-recent").filter((id) => id !== p.id),
      ].slice(0, 5);
      remember(ids);
      store(data.id + "-recent", ids);
      move(0);
      input.current?.blur();
      setSize(1);
      choose(p);
      level(p.level ?? data.levels.find((l) => l.building === p.id)?.id);
      search("");
      report("");
      document.querySelector(".scroll")?.scrollTo(0, 0);
    },
    [data, stop],
  );
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const update = () => system(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    document.documentElement.lang = en ? "en" : "de";
  }, [en]);
  const dark = theme === "auto" ? night : theme === "dark";
  const t = (de: string, eng: string) => (en ? eng : de);
  const title = (p: Place) => (p.kind === "room" ? p.code : en ? p.en : p.name);
  const type = (p: Place) =>
    p.kind === "room"
      ? `${en ? p.en : p.name} · ${t("Etage", "Floor")} ${data.levels.find((l) => l.id === p.level)?.ordinal}`
      : p.kind === "building"
        ? t("Gebäude", "Building")
        : p.category === "bus"
          ? t("Haltestelle", "Bus stop")
          : p.category;
  const matches = useMemo(
    () => find(index, query).flatMap((id) => places.get(id) ?? []),
    [query, index, places],
  );
  const groups = new Map<string, Place[]>();
  for (const p of matches) {
    const heading =
      p.kind === "room"
        ? t("Räume", "Rooms")
        : p.kind === "building"
          ? t("Gebäude", "Buildings")
          : t("Orte", "Places");
    const group = groups.get(heading) ?? [];
    group.push(p);
    groups.set(heading, group);
  }
  const results = [...groups.values()].flat();
  const list = (items: Place[]) => (
    <div className="list">
      {items.map((p) => {
        const Icon =
          p.kind === "building"
            ? Building2
            : p.kind === "room"
              ? DoorOpen
              : p.category === "bus"
                ? Bus
                : MapPin;
        return (
          <button
            className="result"
            id={query ? `choice-${p.id}` : undefined}
            aria-current={query && results[cursor] === p ? "true" : undefined}
            key={p.id}
            onClick={() => select(p)}
          >
            <Icon className={`place-glyph ${p.kind}`} size={36} />
            <span>
              {title(p)}
              <small>{type(p)}</small>
            </span>
          </button>
        );
      })}
    </div>
  );
  const clear = () => {
    setSize(demo ? 1 : 0);
    choose(undefined);
    level(undefined);
    search("");
    report("");
  };
  return (
    <main className="stage" data-theme={theme} data-opaque={opaque}>
      <a className="skip" href="#search">
        {t("Zur Suche", "Skip to search")}
      </a>
      <Boundary
        label={t("Karte konnte nicht geladen werden.", "Map unavailable.")}
      >
        {demo || place || initial ? (
          <CampusMap
            key={`${dark}-${en}`}
            {...{
              data,
              place,
              floor,
              dark,
              en,
              select,
              report: mapStatus,
              lines,
              initial,
            }}
            pick={
              picking
                ? (p) => {
                    setPoint(p);
                    pick(false);
                    report("");
                  }
                : undefined
            }
          />
        ) : (
          <Overview
            {...{ data, dark, en, select, report: mapStatus }}
            open={(center, zoom, gps) => open({ center, zoom, gps })}
          />
        )}
      </Boundary>
      {!routing && !!levels.length && (
        <div className="levels glass">
          {levels.toReversed().map((l) => (
            <button
              key={l.id}
              aria-pressed={floor === l.id}
              onClick={() => {
                choose(data.places.find((p) => p.id === l.building));
                level(l.id);
              }}
            >
              {l.ordinal || t("EG", "G")}
            </button>
          ))}
        </div>
      )}
      <Sheet
        size={size}
        onSize={setSize}
        label={t("Ansicht vergrößern oder verkleinern", "Resize panel")}
      >
        <label className="field">
          <Search size={20} />
          <input
            id="search"
            ref={input}
            aria-label={t("Campus durchsuchen", "Search campus")}
            type="search"
            value={query}
            onChange={(e) => {
              move(0);
              setSize(2);
              search(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                search("");
                move(0);
                e.currentTarget.blur();
                setSize(place || demo ? 1 : 0);
              }
              if (e.key === "Enter" && results[cursor]) select(results[cursor]);
              if (results.length && ["ArrowUp", "ArrowDown"].includes(e.key)) {
                e.preventDefault();
                const next =
                  (cursor + results.length + (e.key === "ArrowUp" ? -1 : 1)) %
                  results.length;
                move(next);
                document
                  .getElementById("choice-" + results[next].id)
                  ?.scrollIntoView({ block: "nearest" });
              }
            }}
            placeholder={t("Gebäude, Raum oder Ort", "Building, room or place")}
          />
        </label>
        {message && <p role="status">{message}</p>}
        {demo && (
          <div className="demo row">
            {t(
              "Demo · Fiktive Wege und Räume",
              "Demo · Fictional paths and rooms",
            )}
            <button
              onClick={() => {
                location.href = new URL("/", location.origin).href;
              }}
            >
              {t("Beenden", "Exit")}
            </button>
          </div>
        )}
        {(query || place) && <h1 className="sr-only">UniNav</h1>}
        {!query && !place && (
          <div className="row sheet-brand">
            <h1 className="brand">
              <MapPinned className="logo" size={24} />
              UniNav
            </h1>
            <div className="row">
              <button
                className="icon"
                aria-label={t("Darstellung", "Appearance") + ": " + theme}
                onClick={() =>
                  mode(
                    theme === "auto"
                      ? "light"
                      : theme === "light"
                        ? "dark"
                        : "auto",
                  )
                }
              >
                {theme === "auto" ? <Monitor /> : dark ? <Moon /> : <Sun />}
              </button>
              <button
                onClick={() => {
                  store("language", [en ? "de" : "en"]);
                  language(!en);
                }}
              >
                <Languages size={18} />
                {en ? "DE" : "EN"}
              </button>
            </div>
          </div>
        )}
        {query ? (
          results.length ? (
            [...groups].map(([heading, items]) => (
              <section key={heading} className="search-group">
                <h2>{heading}</h2>
                {list(items)}
              </section>
            ))
          ) : (
            <p role="status">
              {t(
                "Keine Treffer. Prüfe den Code oder suche ein Gebäude.",
                "No match. Check the code or search for a building.",
              )}
            </p>
          )
        ) : place && routing ? (
          <Directions
            data={data}
            en={en}
            destination={place}
            close={stop}
            {...{ draw, point, floor, level }}
            picking={picking}
            pick={(active) => {
              pick(active);
              setPoint(undefined);
              report(
                active
                  ? t("Tippe auf einen Außenweg.", "Tap an outdoor path.")
                  : "",
              );
            }}
          />
        ) : place ? (
          <section className="block">
            <div className="row">
              <h2>{title(place)}</h2>
              <button
                className="icon"
                aria-label={t("Schließen", "Close")}
                onClick={clear}
              >
                <X />
              </button>
            </div>
            <p>
              {type(place)}{" "}
              {place.building &&
                `· ${t("Gebäude", "Building")} ${place.building}`}
            </p>
            <small>
              {demo
                ? "Demo"
                : `${place.provenance.toUpperCase()} · ${place.verified ? t("Geprüft", "Verified") : t("Ungeprüft", "Unverified")}`}
            </small>
            {place.capacity && (
              <p>
                {place.capacity} {t("Plätze", "seats")} ·{" "}
                {place.equipment?.join(", ")}
              </p>
            )}
            {place.hours && <p>{place.hours}</p>}
            {place.node ? (
              <button className="primary" onClick={() => plan(true)}>
                Route
              </button>
            ) : (
              <p>
                {t(
                  "Keine Route: Ein verbundener Eingang fehlt.",
                  "No route: no connected entrance.",
                )}
              </p>
            )}
            <button
              aria-pressed={saved.includes(place.id)}
              onClick={() => {
                const next = saved.includes(place.id)
                  ? saved.filter((x) => x !== place.id)
                  : [place.id, ...saved];
                save(next);
                if (!store(data.id + "-favorites", next))
                  report(
                    t(
                      "Nur für diese Sitzung gespeichert.",
                      "Saved for this session only.",
                    ),
                  );
              }}
            >
              {saved.includes(place.id)
                ? t("Gemerkt", "Saved")
                : t("Merken", "Save")}
            </button>
            <Share
              key={place.id}
              en={en}
              demo={demo}
              label={title(place)}
              url={`${location.origin}/${place.kind === "room" ? "r/" + encodeURIComponent(place.code) : (place.kind === "building" ? "b/" : "p/") + place.id}${demo ? "?demo" : ""}`}
            />
            {pano ? (
              <>
                <button ref={tourTrigger} onClick={() => show(true)}>
                  360° · {t("Umsehen", "Look around")}
                </button>
                {tour && (
                  <Boundary
                    label={t(
                      "Rundumblick nicht verfügbar",
                      "Panorama unavailable",
                    )}
                  >
                    <Tour
                      views={data.panoramas!}
                      initial={pano.id}
                      en={en}
                      close={() => {
                        show(false);
                        requestAnimationFrame(() =>
                          tourTrigger.current?.focus(),
                        );
                      }}
                    />
                  </Boundary>
                )}
              </>
            ) : (
              <small>
                {t(
                  "Für diesen Ort gibt es noch keinen Rundumblick.",
                  "There is no panorama for this place yet.",
                )}
              </small>
            )}
            {floor &&
              place.kind === "building" &&
              list(data.places.filter((p) => p.level === floor))}
          </section>
        ) : (
          <>
            {!!recent.length && (
              <>
                <div className="row">
                  <h3>{t("Zuletzt gesucht", "Recent")}</h3>
                  <button
                    onClick={() => {
                      remember([]);
                      store(data.id + "-recent", []);
                    }}
                  >
                    {t("Löschen", "Clear")}
                  </button>
                </div>
                {list(lookup(recent))}
              </>
            )}
            {!!saved.length && (
              <>
                <h3>{t("Favoriten", "Favorites")}</h3>
                {list(lookup(saved))}
              </>
            )}
            <div>
              <h2>{t("Universität Paderborn", "Paderborn University")}</h2>
              {!demo && <p>Warburger Straße 100 · 33098 Paderborn</p>}
              <p>
                {demo
                  ? t("Nur zur Erprobung", "For testing only")
                  : t(
                      "Außenkarte · Ungeprüfte OSM-Daten",
                      "Outdoor map · Unverified OSM data",
                    )}
              </p>
            </div>
            {!demo && (
              <button
                onClick={() => {
                  location.href = new URL("/?demo", location.origin).href;
                }}
              >
                {t(
                  "Indoor-Navigation als Demo testen",
                  "Try the indoor navigation demo",
                )}
              </button>
            )}
            <div className="chipbar">
              {[...new Set(data.places.map((p) => p.category))].map((k) => (
                <button
                  key={k}
                  onClick={() => {
                    search(k);
                    move(0);
                  }}
                >
                  {(
                    {
                      building: t("Gebäude", "Buildings"),
                      parking: t("Parkplätze", "Parking"),
                      bus: "Bus",
                      seminar: "Seminar",
                      study: t("Lernplätze", "Study"),
                    } as Record<string, string>
                  )[k] ?? k}
                </button>
              ))}
            </div>
            <h3>{t("Orte entdecken", "Explore places")}</h3>
            {list(
              demo
                ? data.places.filter((p) => p.kind !== "room")
                : data.places.filter((p) =>
                    [
                      "Audimax",
                      "Universitätsbibliothek",
                      "ME",
                      "O",
                      "A",
                      "C",
                    ].includes(p.code),
                  ),
            )}
            <small>
              {new Date(data.updatedAt).toLocaleDateString(en ? "en" : "de")} ·{" "}
              {t("Version", "Revision")} {revision}
            </small>
          </>
        )}
        <label className="row">
          {t("Transparenz reduzieren", "Reduce transparency")}
          <input
            type="checkbox"
            checked={opaque}
            onChange={(e) => {
              const value = e.target.checked;
              setOpaque(value);
              store("opaque", [value ? "yes" : "no"]);
            }}
          />
        </label>
        <Offline en={en} />
        <div className="row">
          <a href="/info">{t("Info & Datenschutz", "Info & privacy")}</a>
          <a href="/admin">{t("Verwaltung", "Admin")}</a>
        </div>
      </Sheet>
    </main>
  );
}
