"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState, useRef, useMemo } from "react";
import { find, type Index } from "@/lib/search";
import { read, store } from "@/lib/preferences";
import {
  loadPersonal,
  personalKey,
  lookLink,
  type Personal,
} from "@/lib/personal";
import {
  Building2,
  Bus,
  DoorOpen,
  MapPin,
  MapPinned,
  SearchX,
  CloudOff,
  Search,
  Sun,
  Moon,
  Monitor,
  Languages,
} from "lucide-react";
import { Offline } from "@/components/Offline";
import { Overview, type OverviewFrame } from "@/components/Overview";
import { Boundary } from "@/components/Boundary";
import { Sheet } from "@/components/Sheet";
import { PlacePreview } from "./PlacePreview";
import { MapOptions } from "./MapOptions";
import { defaults, type Options } from "@/lib/map-options";
import type { Campus, Place, Point } from "@/lib/model";
const Directions = dynamic(
  () => import("./Directions").then((m) => m.Directions),
  { ssr: false },
);
const PlaceCard = dynamic(() => import("./PlaceCard"), { ssr: false });
const Preferences = dynamic(() => import("./Personal"), { ssr: false });
const Live = dynamic(() => import("./Live"), { ssr: false });
const MapTrace = dynamic(() => import("./MapTrace"), { ssr: false });
const CampusMap = dynamic(() => import("@/components/CampusMap"), {
  ssr: false,
});
type Snapshot = {
  data: Campus;
  revision: number;
  index: Index;
  preview?: boolean;
  feedback?: boolean;
};
function scrollToSearch() {
  document.querySelector(".sheet .scroll")?.scrollTo(0, 0);
}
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
  if (error) {
    const en = (read("language")[0] ?? navigator.language).startsWith("en");
    return (
      <main className="problem-page" lang={en ? "en" : "de"}>
        <section className="empty-state">
          <CloudOff size={36} />
          <h1>{en ? "Campus unavailable" : "Campusdaten nicht verfügbar"}</h1>
          <p>
            {en
              ? "Check your connection and try again."
              : "Prüfe deine Verbindung und versuche es noch einmal."}
          </p>
          <button className="primary" onClick={() => location.reload()}>
            {en ? "Retry" : "Erneut versuchen"}
          </button>
          <a href="https://www.uni-paderborn.de/universitaet/anreise-lageplan">
            {en ? "Official campus map" : "Offizieller Lageplan"}
          </a>
        </section>
      </main>
    );
  }
  if (!snapshot) return children;
  return <Explorer {...snapshot} />;
}
function Explorer({ data, revision, index, preview, feedback }: Snapshot) {
  const [network, updateNetwork] = useState({data, revision});
  const demo = data.provenance === "demo";
  const [meeting, meet] = useState("");
  const [live, setLive] = useState<"off" | "open" | "hidden" | "picking">(() =>
    !demo && location.hash.startsWith("#live=") ? "open" : "off",
  );
  const [members, pins] = useState<import("@/lib/live").Member[]>([]);
  const [personal, setPersonal] = useState(() => loadPersonal(data));
  const view = personal.map ?? defaults;
  const overview = useRef<OverviewFrame | undefined>(undefined);
  const [previous, saveFrame] = useState<OverviewFrame>();
  const [backdrop, hold] = useState<OverviewFrame>();
  const release = useCallback(() => hold(undefined), []);
  function changeView(next: Options) {
    const updated = { ...personal, map: next };
    if (!commit(updated)) setPersonal(updated);
  }
  const [initial, open] = useState<{
    center: Point;
    zoom: number;
    gps?: boolean;
  }>();
  const [en, language] = useState(() =>
    (read("language")[0] ?? navigator.language).startsWith("en"),
  );
  const { favorites: saved, theme, opaque } = personal;
  const [settings, configure] = useState(() => !!lookLink(location.hash));
  function commit(value: Personal) {
    try {
      localStorage.setItem(personalKey(data), JSON.stringify(value));
      setPersonal(value);
      return true;
    } catch {
      return false;
    }
  }
  function mode(theme: Personal["theme"]) {
    const next = { ...personal, theme };
    if (!commit(next)) setPersonal(next);
  }
  const [recent, remember] = useState(() => read(data.id + "-recent"));
  const [cursor, move] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const places = useMemo(
    () => new Map(data.places.map((p) => [p.id, p])),
    [data],
  );
  const lookup = (ids: string[]) => ids.flatMap((id) => places.get(id) ?? []);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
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
  useEffect(() => {
    document.documentElement.style.fontSize = personal.large ? "118%" : "";
    return () => {
      document.documentElement.style.fontSize = "";
    };
  }, [personal.large]);
  const [night, system] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const [query, setQuery] = useState("");
  const [category, filter] = useState("");
  const [expanded, expand] = useState(false);
  const [limit, setLimit] = useState(80);
  function search(text: string) {
    filter("");
    setQuery(text);
  }
  const [routing, plan] = useState(location.pathname === "/route");
  const [picking, pick] = useState(false);
  const [point, setPoint] = useState<Point>();
  const [lines, draw] = useState<import("@/lib/routing").RouteOverlay>();
  const [centerRequest, recenter] = useState(0);
  const [origin, rememberOrigin] = useState<{
    id: string;
    left: number;
    top: number;
    time: number;
  }>();
  const [place, choose] = useState(() => {
    const [, kind, key] = location.pathname.split("/");
    if (kind === "route")
      return places.get(new URLSearchParams(location.search).get("to") ?? "");
    return data.places.find((p) =>
      kind === "r"
        ? p.kind === "room" && encodeURIComponent(p.code) === key
        : p.id === key || encodeURIComponent(p.id) === key,
    );
  });
  const [floor, level] = useState(place?.level);
  const [size, setSize] = useState(
    place || demo || !["/", "/app"].includes(location.pathname) ? 1 : 0,
  );
  const [message, report] = useState(() =>
    !["/", "/app"].includes(location.pathname) && !place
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
  const selectedBuilding =
    place?.kind === "building" ? place.id : place?.building;
  const levels = data.levels.filter((l) => l.building === selectedBuilding);
  function changeFloor(id: string) {
    choose(places.get(selectedBuilding ?? ""));
    level(id);
    setSize(1);
    scrollToSearch();
  }
  const select = useCallback(
    (p: Place) => {
      if (live === "picking") {
        if (!p.node) {
          report(
            en
              ? "Choose a place linked to a path."
              : "Bitte einen Ort mit Wegeanschluss wählen.",
          );
          return;
        }
        meet(p.id);
        setLive("open");
        report("");
        return;
      }
      stop();
      saveFrame(overview.current);
      if (document.querySelector(".map.overview")) hold(overview.current);
      const ids = [
        p.id,
        ...read(data.id + "-recent").filter((id) => id !== p.id),
      ].slice(0, 5);
      remember(ids);
      store(data.id + "-recent", ids);
      move(0);
      document.getElementById("search")?.blur();
      setSize(1);
      choose(p);
      level(p.level ?? data.levels.find((l) => l.building === p.id)?.id);
      search("");
      report("");
      scrollToSearch();
    },
    [data, stop, live, en],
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
          : p.category === "parking"
            ? t("Parkplatz", "Parking")
            : p.category;
  const matches = useMemo(
    () =>
      category
        ? data.places.filter((p) => p.category === category)
        : query
          ? find(index, query).flatMap((id) => places.get(id) ?? [])
          : [],
    [query, index, places, category, data],
  );
  const groups = new Map<string, Place[]>();
  for (const p of matches.slice(0, limit)) {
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
  const positions = new Map(results.map((p, i) => [p.id, i]));
  const categories: Record<string, string> = {
    building: t("Gebäude", "Buildings"),
    parking: t("Parkplätze", "Parking"),
    bus: "Bus",
    seminar: "Seminar",
    study: t("Lernplätze", "Study"),
  };
  const favorites = lookup(saved);
  const history = lookup(recent).filter((p) => !saved.includes(p.id));
  const clearRecent = () => {
    remember([]);
    store(data.id + "-recent", []);
  };
  function openResult(time: number, p: Place, element?: Element | null) {
    const box = element?.querySelector("span")?.getBoundingClientRect();
    if (box && box.top >= 0 && box.bottom <= innerHeight)
      rememberOrigin({ id: p.id, left: box.left, top: box.top, time });
    select(p);
  }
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
            onFocus={() => {
              if (query) move(positions.get(p.id)!);
            }}
            onPointerMove={(e) => {
              if (
                query &&
                results[cursor] !== p &&
                e.pointerType === "mouse" &&
                (e.movementX || e.movementY)
              )
                move(positions.get(p.id)!);
            }}
            onClick={(e) => openResult(e.timeStamp, p, e.currentTarget)}
          >
            <Icon className={`place-glyph ${p.kind}`} size={36} />
            <span>
              {title(p)}
              <small>{type(p)}</small>
            </span>
            {query && results[cursor] === p && (
              <PlacePreview data={data} place={p} dark={dark} />
            )}
          </button>
        );
      })}
    </div>
  );
  const clear = () => {
    setSize(demo ? 1 : 0);
    choose(undefined);
    release();
    level(undefined);
    search("");
    report("");
  };
  return (
    <main
      className="stage"
      data-theme={theme}
      data-opaque={opaque}
      data-accent={personal.accent}
      data-compact={personal.compact}
      data-night={dark}
    >
      {new URLSearchParams(location.search).get("measure") === "1" && (
        <MapTrace en={en} />
      )}
      {settings && (
        <Preferences
          data={data}
          feedback={feedback}
          en={en}
          current={personal}
          save={commit}
          select={select}
          place={place}
          close={() => {
            configure(false);
            if (lookLink(location.hash))
              window.history.replaceState(
                null,
                "",
                location.pathname + location.search,
              );
          }}
        />
      )}
      <a className="skip" href="#search">
        {t("Zur Suche", "Skip to search")}
      </a>
      <Boundary
        label={t("Karte konnte nicht geladen werden.", "Map unavailable.")}
      >
        {members.length > 0 ||
        demo ||
        place ||
        initial ||
        view.mode !== "standard" ||
        view.pitch ||
        view.xray ||
        view.outside !== 1 ||
        view.outer !== "#687994" ? (
          <CampusMap
            onReady={release}
            previous={previous}
            members={members}
            view={view}
            changeView={changeView}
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
              centerRequest,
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
            previous={previous}
            snapshotRef={overview}
            {...{ data, dark, en, select, report: mapStatus }}
            open={(center, zoom, gps) => {
              if (!gps) changeView({ ...view, pitch: 52 });
              open({ center, zoom, gps });
            }}
          />
        )}
      </Boundary>
      {place && backdrop && (
        <div
          aria-hidden="true"
          className="map map-loading"
          style={{
            pointerEvents: "none",
            backgroundImage: `url(/overview-${dark ? "dark" : "light"}.svg)`,
            backgroundRepeat: "no-repeat",
            backgroundPosition: backdrop.backgroundPosition,
            backgroundSize: backdrop.backgroundSize,
          }}
        />
      )}
      {live !== "off" && !preview && (
        <Live
          home={personal.home}
          defaultDuration={personal.liveDuration}
          data={network.data}
          en={en}
          open={live === "open"}
          meeting={meeting}
          meet={meet}
          reopen={() => {
            setLive("open");
            report("");
          }}
          pickMeeting={() => {
            setLive("picking");
            setSize(0);
            report(
              t(
                "Treffpunkt auf der Karte wählen.",
                "Choose a meeting point on the map.",
              ),
            );
          }}
          hide={() =>
            setLive((state) => (state === "picking" ? state : "hidden"))
          }
          pins={pins}
        />
      )}
      <MapOptions
        en={en}
        demo={demo}
        value={view}
        place={place}
        change={changeView}
      />
      {demo && (
        <button
          className="demo demo-exit"
          onClick={() => {
            location.href = new URL("/app", location.origin).href;
          }}
        >
          {t("Demo · Fiktive Karte", "Demo · Fictional map")}{" "}
          <span>{t("Beenden", "Exit")}</span>
        </button>
      )}
      {!routing && !!levels.length && (
        <div className="levels glass">
          {levels.toReversed().map((l) => (
            <button
              key={l.id}
              aria-pressed={floor === l.id}
              onClick={() => changeFloor(l.id)}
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
              scrollToSearch();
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
              if (e.key === "Enter" && results[cursor])
                openResult(
                  e.timeStamp,
                  results[cursor],
                  document.getElementById("choice-" + results[cursor].id),
                );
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
            <>
              <span className="sr-only" role="status">
                {cursor + 1} {t("von", "of")} {results.length} ·{" "}
                {title(results[cursor])} · {type(results[cursor])}
              </span>
              {[...groups].map(([heading, items]) => (
                <section key={heading} className="search-group">
                  <h2>{heading}</h2>
                  {list(items)}
                </section>
              ))}
              {matches.length > limit && (
                <button onClick={() => setLimit(limit + 80)}>
                  {t("Weitere Treffer", "More results")}
                </button>
              )}
            </>
          ) : (
            <section className="empty-state">
              <SearchX size={32} />
              <div role="status">
                <h2>{t("Keine Treffer", "No matches")}</h2>
              </div>
              <p>
                {t(
                  "Prüfe den Raumcode oder suche nach einem Gebäude.",
                  "Check the room code or search for a building.",
                )}
              </p>
              <button
                onClick={() => {
                  search("");
                  move(0);
                  input.current?.focus();
                }}
              >
                {t("Suche löschen", "Clear search")}
              </button>
            </section>
          )
        ) : place && routing ? (
          <Directions
            personal={personal}
            saveRules={(avoid) => commit({ ...personal, avoid })}
            data={network.data}
            revision={network.revision}
            updateNetwork={preview ? undefined : updateNetwork}
            en={en}
            destination={place}
            center={() => {
              setSize(1);
              recenter((n) => n + 1);
            }}
            close={() => {
              level(place.level);
              stop();
              scrollToSearch();
            }}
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
          <PlaceCard
            key={place.id}
            origin={origin}
            {...{ data, place, floor, en, changeFloor }}
            title={title(place)}
            subtitle={type(place)}
            saved={saved.includes(place.id)}
            close={clear}
            center={() => {
              setSize(1);
              recenter((n) => n + 1);
            }}
            route={() => {
              setSize(1);
              plan(true);
              scrollToSearch();
            }}
            save={() => {
              const next = saved.includes(place.id)
                ? saved.filter((x) => x !== place.id)
                : [place.id, ...saved];
              if (!commit({ ...personal, favorites: next })) {
                setPersonal({ ...personal, favorites: next });
                report(
                  t(
                    "Nur für diese Sitzung gespeichert.",
                    "Saved for this session only.",
                  ),
                );
              }
            }}
          >
            <button onClick={() => configure(true)}>
              {t("Notiz & Sammlung", "Note & collection")}
            </button>
            {floor &&
              place.kind === "building" &&
              list(data.places.filter((p) => p.level === floor))}
          </PlaceCard>
        ) : (
          <>
            {personal.home && (
              <button onClick={() => select(places.get(personal.home)!)}>
                {t("Zuhause", "Home")} · {title(places.get(personal.home)!)}
              </button>
            )}
            {!!favorites.length && (
              <section className="personal">
                <div className="row">
                  <h2>{t("Favoriten", "Favorites")}</h2>
                  {!!recent.length && !history.length && (
                    <button onClick={clearRecent}>
                      {t("Verlauf löschen", "Clear history")}
                    </button>
                  )}
                </div>
                {list(favorites)}
              </section>
            )}
            {!!history.length && (
              <section className="personal">
                <div className="row">
                  <h2>{t("Zuletzt gewählt", "Recent")}</h2>
                  <button onClick={clearRecent}>{t("Löschen", "Clear")}</button>
                </div>
                {list(history)}
              </section>
            )}
            {!demo && !preview && (
              <button onClick={() => setLive("open")}>
                {t("Live-Standort", "Live location")}
              </button>
            )}
            <section className="discover">
              <div className="row">
                <h2>{t("Orte entdecken", "Explore places")}</h2>
                <button
                  aria-controls="discover-tiles"
                  aria-expanded={expanded}
                  onClick={() => {
                    expand(!expanded);
                    setSize(2);
                  }}
                >
                  {expanded ? t("Weniger", "Less") : t("Alle", "Show all")}
                </button>
              </div>
              <div className="chipbar">
                {[...new Set(data.places.map((p) => p.category))].map((k) => (
                  <button
                    key={k}
                    onClick={() => {
                      filter(k);
                      setLimit(80);
                      setQuery(categories[k] ?? k);
                      move(0);
                      setSize(2);
                      input.current?.focus();
                      input.current?.select();
                      scrollToSearch();
                    }}
                  >
                    {categories[k] ?? k}
                  </button>
                ))}
              </div>
              <div
                id="discover-tiles"
                className="tiles"
                data-expanded={expanded}
              >
                {data.places
                  .filter((p) =>
                    demo
                      ? p.kind !== "room"
                      : [
                          "Audimax",
                          "Universitätsbibliothek",
                          "ME",
                          "O",
                          "A",
                          "C",
                        ].includes(p.code),
                  )
                  .map((p) => (
                    <button key={p.id} onClick={() => select(p)}>
                      <PlacePreview data={data} place={p} dark={dark} />
                      <span>
                        {p.code === "Universitätsbibliothek"
                          ? t("Bibliothek", "Library")
                          : title(p).length < 3
                            ? `${type(p)} ${title(p)}`
                            : title(p)}
                      </span>
                    </button>
                  ))}
              </div>
            </section>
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
                  location.href = new URL("/app?demo", location.origin).href;
                }}
              >
                {t(
                  "Indoor-Navigation als Demo testen",
                  "Try the indoor navigation demo",
                )}
              </button>
            )}
            <small>
              {new Date(data.updatedAt).toLocaleDateString(en ? "en" : "de")} ·{" "}
              {preview
                ? t("Vorschau · nur lesbar", "Read-only preview")
                : `${t("Version", "Revision")} ${revision}`}
            </small>
          </>
        )}
        {!query && !routing && (
          <label className="row">
            {t("Transparenz reduzieren", "Reduce transparency")}
            <input
              type="checkbox"
              checked={opaque}
              onChange={(e) => {
                const value = e.target.checked;
                const next = { ...personal, opaque: value };
                if (!commit(next)) setPersonal(next);
              }}
            />
          </label>
        )}
        <Offline en={en} />
        {!query && !place && (
          <button onClick={() => configure(true)}>
            {t("Einstellungen", "Settings")}
          </button>
        )}
        {!query && !routing && (
          <div className="row">
            <a href="/info">{t("Info & Datenschutz", "Info & privacy")}</a>
            {!preview && <a href="/admin">{t("Verwaltung", "Admin")}</a>}
          </div>
        )}
      </Sheet>
    </main>
  );
}
