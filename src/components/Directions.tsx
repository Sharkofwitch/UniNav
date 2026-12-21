"use client";
import { useEffect, useMemo, useState, useEffectEvent } from "react";
import { locate, deviation } from "@/lib/progress";
import {
  instructions,
  nearest,
  profiles,
  type Profile,
  type Route,
  type RouteOverlay,
  type Comparison,
} from "@/lib/routing";
import type { Campus, Place, Point } from "@/lib/model";
import { ArrowDownUp, X } from "lucide-react";
import { Share } from "./Share";
import { Avoid, useAvoid } from "./Avoid";

function duration(seconds: number) {
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")} min`;
}
// A change to a room description, media or audit timestamps alone does not
// invalidate the current instructions. Keep the active worker result in place.
function networkKey(c: Campus) {
  return JSON.stringify([
    c.wait,
    c.nodes.map((n) => [n.id, n.position, n.kind, n.level]),
    c.edges.map((e) => [
      e.id,
      e.from,
      e.to,
      e.kind,
      e.length,
      e.width,
      e.stepFree,
      e.covered,
      e.oneWay,
      e.extra,
      e.closedUntil,
      e.verified,
      e.provenance,
    ]),
    c.levels.map((l) => [l.id, l.building, l.ordinal]),
    c.places.map((p) => [p.id, p.node, p.level, p.position]),
  ]);
}
function Arrival({ seconds, en }: { seconds: number; en: boolean }) {
  const [now, tick] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  return (
    <span>
      {en ? "Arrival" : "Ankunft"}{" "}
      {new Date(now + seconds * 1000).toLocaleTimeString(
        en ? "en-GB" : "de-DE",
        { hour: "2-digit", minute: "2-digit" },
      )}
    </span>
  );
}

export function Directions({
  data: campus,
  revision,
  updateNetwork,
  personal,
  saveRules,
  en,
  destination,
  close,
  center,
  draw,
  pick,
  picking,
  point,
  floor,
  level,
}: {
  data: Campus;
  revision: number;
  updateNetwork?: (next: { data: Campus; revision: number }) => void;
  personal: import("@/lib/personal").Personal;
  saveRules: (rules: import("@/lib/avoid").Rule[]) => boolean;
  en: boolean;
  destination: Place;
  close: () => void;
  center: () => void;
  draw: (lines?: RouteOverlay) => void;
  pick: (active: boolean) => void;
  picking: boolean;
  point?: Point;
  floor?: string;
  level: (f?: string) => void;
}) {
  const t = (de: string, eng: string) => (en ? eng : de);
  const [step, advance] = useState(-1);
  const planning = step < 0;
  const [guidanceData, keepGuidance] = useState<Campus>();
  const network = planning ? campus : (guidanceData ?? campus);
  const data = useMemo(
    () => ({ ...network, walkingSpeed: personal.speed }),
    [network, personal.speed],
  );
  const demo = data.provenance === "demo";
  const lengthText = (meters: number) =>
    personal.units === "ft"
      ? `${Math.round(meters / 0.3048)} ft`
      : `${Math.round(meters)} m`;
  const params = new URLSearchParams(location.search);
  const [start, from] = useState(params.get("from") ?? (demo ? "bus" : ""));
  const [end, to] = useState(destination.id);
  const [via, setVia] = useState(() => params.getAll("via").slice(0, 3));
  const [weights, setWeights] = useState({ stairs: 0, uncovered: 0 });
  const [profile, change] = useState<Profile>(
    () => profiles.find((p) => p === params.get("profile")) ?? personal.profile,
  );
  const wishes = useMemo(
    () =>
      profile === "standard" && (weights.stairs || weights.uncovered)
        ? weights
        : undefined,
    [profile, weights],
  );
  const criteria: Record<Profile, [string, string]> = {
    standard: [
      t("Schnellste", "Fastest"),
      t(
        "Kürzeste Gehzeit inklusive Wartezeiten.",
        "Least travel time, including waits.",
      ),
    ],
    shortest: [
      t("Kürzeste", "Shortest"),
      t(
        "Der kürzeste Weg in Metern, auch wenn er länger dauert.",
        "Shortest distance, even if it takes longer.",
      ),
    ],
    easy: [
      t("Einfachste", "Simplest"),
      t(
        "Bevorzugt weniger Abbiegungen und Etagenwechsel.",
        "Prefers fewer turns and floor changes.",
      ),
    ],
    relaxed: [
      t("Gemütlich", "Relaxed"),
      t(
        "Bevorzugt Wege ohne Treppen. Höchstens 60 % mehr Zeit als der schnellste erlaubte Weg.",
        "Prefers paths without stairs. At most 60% longer than the fastest allowed route.",
      ),
    ],
    covered: [
      t("Überdacht", "Covered"),
      t(
        "Bevorzugt als überdacht markierte Abschnitte.",
        "Prefers segments marked as covered.",
      ),
    ],
    stepfree: [
      t("Barrierefrei", "Step-free"),
      t(
        "Nur stufenlose Wege ab 90 cm Breite.",
        "Only step-free paths at least 90 cm wide.",
      ),
    ],
  };
  const [note, notify] = useState("");
  const [local, setPoint] = useState<Point>();
  const [checkedAt, checkClosures] = useState(Date.now);
  const expiry = data.edges.reduce(
    (next, edge) =>
      edge.closedUntil && edge.closedUntil > checkedAt
        ? Math.min(next, edge.closedUntil)
        : next,
    Infinity,
  );
  useEffect(() => {
    if (!planning || !Number.isFinite(expiry)) return;
    const timer = setTimeout(
      () => checkClosures(Date.now()),
      Math.max(0, Math.min(2147483647, expiry - Date.now())),
    );
    return () => clearTimeout(timer);
  }, [planning, expiry, checkedAt]);
  const routingData = useMemo(
    () => ({
      ...data,
      edges: data.edges.filter(
        (edge) => !edge.closedUntil || edge.closedUntil <= checkedAt,
      ),
    }),
    [data, checkedAt],
  );
  const avoid = useAvoid(personal.avoid ?? [], saveRules, step >= 0);
  const { rules, paused } = avoid;
  const [follow, watch] = useState(false);
  const options = data.places.filter((p) => p.node);
  const placeName = (id: string) => {
    const p = options.find((p) => p.id === id);
    if (!p) return id;
    return p.kind === "room" ? p.code : en ? p.en : p.name;
  };
  const source = local ?? point;
  const { origin, goal } = useMemo(() => {
    const a = source
      ? nearest(data, source)?.id
      : data.places.find((p) => p.id === start)?.node;
    const b = data.places.find((p) => p.id === end)?.node;
    return {
      origin: a,
      goal: b,
    };
  }, [data, source, start, end]);
  const request = useMemo(
    () =>
      origin && goal
        ? {
            data: routingData,
            start: origin,
            end: goal,
            via: via
              .filter(Boolean)
              .map((id) => data.places.find((p) => p.id === id)?.node ?? ""),
            wishes,
            profile,
            exclude: paused ? [] : rules.map((r) => r.target),
          }
        : undefined,
    [data, routingData, origin, goal, profile, rules, paused, via, wishes],
  );
  const [answer, receive] = useState<{
    request: Comparison;
    routes?: Route[];
    conflict?: boolean;
  }>();
  const [variant, choose] = useState(() => Number(params.get("variant") ?? 0));
  const [revisionNotice, setRevisionNotice] = useState<
    "updated" | "paused" | "offline"
  >();
  const applyRevision = useEffectEvent(
    (next: { data: Campus; revision: number }) => {
      if (next.data.id !== campus.id || next.revision <= revision) return;
      if (!planning && networkKey(campus) === networkKey(next.data)) {
        setRevisionNotice(undefined);
        updateNetwork?.({ data: next.data, revision: next.revision });
        return;
      }
      if (!planning) {
        watch(false);
        advance(-1);
        setPoint(undefined);
      }
      choose(0);
      checkClosures(Date.now());
      setRevisionNotice(planning ? "updated" : "paused");
      updateNetwork?.({ data: next.data, revision: next.revision });
    },
  );
  useEffect(() => {
    if (!updateNetwork) return;
    const url = "/api/campus" + (demo ? "?demo" : "");
    let active = true,
      busy = false;
    async function check() {
      if (document.hidden || busy) return;
      if (!navigator.onLine) {
        setRevisionNotice("offline");
        return;
      }
      busy = true;
      try {
        const options = {
          cache: "no-store",
          credentials: "omit",
          referrerPolicy: "no-referrer",
          signal: AbortSignal.timeout(8000),
        } as const;
        const head = await fetch(url, { ...options, method: "HEAD" });
        const latest = Number(head.headers.get("X-UniNav-Revision"));
        if (!active) return;
        if (!head.ok || !Number.isSafeInteger(latest) || latest < revision)
          throw Error();
        if (latest === revision) {
          setRevisionNotice((value) =>
            value === "offline" ? undefined : value,
          );
          return;
        }
        const response = await fetch(url, options);
        if (!response.ok) throw Error();
        const next = await response.json();
        // The service worker may have supplied the previous offline snapshot.
        if (
          !Number.isSafeInteger(next.revision) ||
          next.revision < latest ||
          next.data?.id !== campus.id
        )
          throw Error();
        if (active) applyRevision(next);
      } catch {
        if (active) setRevisionNotice("offline");
      } finally {
        busy = false;
      }
    }
    queueMicrotask(() => {
      if (active) void check();
    });
    const timer = window.setInterval(check, 30000);
    window.addEventListener("online", check);
    window.addEventListener("offline", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("online", check);
      window.removeEventListener("offline", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [campus.id, demo, revision, updateNetwork]);
  useEffect(() => {
    if (!request) return;
    let worker: Worker | undefined;
    let cancelled = false;
    const finish = (result?: { routes: Route[]; conflict: boolean }) => {
      if (!cancelled) receive({ request, ...result });
      worker?.terminate();
    };
    try {
      worker = new Worker(new URL("./routes.worker.ts", import.meta.url));
      worker.onmessage = ({
        data,
      }: MessageEvent<{ routes: Route[]; conflict: boolean }>) => finish(data);
      worker.onerror = () => finish();
      worker.onmessageerror = () => finish();
      worker.postMessage(request);
    } catch {
      queueMicrotask(() => finish());
    }
    return () => {
      cancelled = true;
      worker?.terminate();
    };
  }, [request]);
  const current = request && answer?.request === request ? answer : undefined;
  const routes = current?.routes;
  const selected = routes?.[variant] ? variant : 0;
  const result = routes?.[selected];
  const [tracked, track] = useState<{
    route: Route;
    leg: number;
    fraction: number;
    passed: number;
    arrived: boolean;
  }>();
  const steps = result ? instructions(data, result, en, profile) : [];
  const focus = result?.legs[steps[step]?.first]?.from.position;
  const levels = [
    ...new Set(result?.legs.flatMap((l) => [l.from.level, l.to.level])),
  ];
  useEffect(() => {
    if (!routes) return;
    draw({
      focus,
      transitions: routes[selected]?.legs.flatMap(({ from, to }) => {
        if (
          !from.level ||
          !to.level ||
          from.level === to.level ||
          (from.level !== floor && to.level !== floor)
        )
          return [];
        const a = data.levels.find((l) => l.id === from.level),
          b = data.levels.find((l) => l.id === to.level);
        return a && b
          ? [
              {
                node: floor === from.level ? from.id : to.id,
                from: a.ordinal,
                to: b.ordinal,
              },
            ]
          : [];
      }),
      choose: step < 0 ? choose : undefined,
      segments: routes.flatMap((r, index) =>
        step >= 0 && index !== selected
          ? []
          : r.legs
              .filter(
                (l) =>
                  l.from.level === floor || (l.to.level === floor && !!floor),
              )
              .map((l) => ({
                points: [l.from.position, l.to.position],
                index,
                active: index === selected,
              })),
      ),
    });
    return () => draw(undefined);
  }, [draw, routes, selected, floor, step, focus, data.levels]);
  const fix = useEffectEvent(
    (position: Point, accuracy: number, count: number) => {
      if (
        !Number.isFinite(accuracy) ||
        accuracy < 0 ||
        accuracy > 25 ||
        !position.every(Number.isFinite)
      ) {
        notify(t("Standort zu ungenau.", "Location too imprecise."));
        if (step < 0) setPoint(undefined);
        return 0;
      }
      if (step < 0) {
        notify("");
        setPoint(position);
        return 0;
      }
      if (!result || !steps[step]) return 0;
      const passed = tracked?.route === result ? tracked.passed : 0;
      const match = locate(
        result,
        position,
        accuracy,
        steps[step].first,
        request?.via ?? [],
        passed,
      );
      const misses = deviation(count, match.gap, accuracy);
      if (misses >= 3) {
        if (!nearest(data, position)) {
          notify(
            t(
              "Abseits des Wegenetzes. Route bleibt erhalten.",
              "Outside the path network. Keeping route.",
            ),
          );
          return 0;
        }
        notify(
          t("Route bei Abweichung neu berechnet.", "Rerouted after deviation."),
        );
        choose(0);
        if (passed) setVia(via.filter(Boolean).slice(passed));
        advance(0);
        setPoint(position);
        return 0;
      }
      notify(
        misses ? t("Abweichung wird geprüft …", "Checking deviation…") : "",
      );
      if (match.gap < 15) {
        track({ route: result, ...match });
        if (match.arrived) watch(false);
        else if (match.passed > passed)
          notify(t("Zwischenziel erreicht.", "Stop reached."));
        const index = steps.findLastIndex((s) => s.first <= match.leg);
        if (index > step && !steps[index].level) advance(index);
      }
      return misses;
    },
  );
  useEffect(() => {
    if (!follow || demo) return;
    let listening = true;
    let misses = 0,
      last = -1;
    const stop = () => {
      if (!listening) return;
      watch(false);
      setPoint(undefined);
      advance(-1);
      notify(
        en
          ? "Location unavailable. Select a start."
          : "Standort fehlt. Start auswählen.",
      );
    };
    if (!navigator.geolocation) {
      queueMicrotask(stop);
      return;
    }
    const id = navigator.geolocation.watchPosition(
      ({ coords, timestamp }) => {
        if (
          !listening ||
          !Number.isFinite(timestamp) ||
          timestamp <= last ||
          timestamp > Date.now() ||
          Date.now() - timestamp > 30000
        )
          return;
        last = timestamp;
        misses = fix(
          [coords.longitude, coords.latitude],
          coords.accuracy,
          misses,
        );
      },
      stop,
      { enableHighAccuracy: true, timeout: 10000 },
    );
    return () => {
      listening = false;
      navigator.geolocation.clearWatch(id);
    };
  }, [demo, follow, en]);
  function field(value: string, set: (id: string) => void, name: string) {
    return (
      <label>
        {name}
        <select
          className="w-full"
          value={value}
          onChange={(e) => {
            set(e.target.value);
            avoid.resetTrip();
            choose(0);
            advance(-1);
          }}
        >
          <option value="">{t("Ort wählen", "Choose place")}</option>
          {options.map((p) => (
            <option key={p.id} value={p.id}>
              {p.kind === "room" ? p.code : en ? p.en : p.name}
            </option>
          ))}
        </select>
      </label>
    );
  }
  function goToStep(index: number) {
    if (index === 0) {
      keepGuidance(campus);
      setRevisionNotice((value) => (value === "offline" ? value : undefined));
    }
    if (index > 0 || steps[index].level) watch(false);
    advance(index);
    level(steps[index].level);
    document.querySelector(".sheet .scroll")?.scrollTo(0, 0);
  }
  const active = steps[step];
  const revisionMessage = revisionNotice && (
    <p role="status">
      {revisionNotice === "offline"
        ? t(
            "Sperrungen nicht abrufbar. Letzter bekannter Stand gilt.",
            "Cannot check closures. Using last known data.",
          )
        : revisionNotice === "paused"
          ? t(
              "Wegführung gestoppt: Das Wegenetz wurde aktualisiert. Start und Route erneut prüfen.",
              "Guidance stopped: the network changed. Review your start and route.",
            )
          : t(
              "Wegenetz aktualisiert. Route neu geprüft.",
              "Network updated. Route checked again.",
            )}
    </p>
  );
  if (active) {
    const remaining = steps.slice(step);
    let walked = 0;
    if (
      follow &&
      result &&
      tracked?.route === result &&
      tracked.leg >= active.first
    ) {
      for (let i = active.first; i <= tracked.leg; i++)
        walked +=
          result.legs[i].edge.length *
          (i === tracked.leg ? tracked.fraction : 1);
    }
    const left = Math.max(0, active.length - walked);
    const seconds =
      remaining.reduce((total, s) => total + s.seconds, 0) -
      active.seconds * (1 - left / (active.length || 1));
    const distance =
      remaining.reduce((total, s) => total + s.length, 0) - walked;
    const next = steps[step + 1];
    const finish = () => {
      watch(false);
      setPoint(undefined);
      close();
    };
    const floorName = active.level
      ? `${t("Etage", "Floor")} ${data.levels.find((l) => l.id === active.level)?.ordinal}`
      : t("Draußen", "Outside");
    if (result && tracked?.route === result && tracked.arrived)
      return (
        <section className="guidance" aria-label={t("Wegführung", "Guidance")}>
          <h2 role="status">
            {t("Ziel erreicht", "Arrived")} · {placeName(end)}
          </h2>
          <p>
            {t(
              "Außenortung beendet. Der Eingang ist ungeprüft.",
              "Outdoor tracking stopped. The entrance is unverified.",
            )}
          </p>
          <button onClick={finish}>{t("Beenden", "Finish")}</button>
        </section>
      );
    return (
      <section aria-label={t("Wegführung", "Guidance")} className="guidance">
        {revisionMessage}
        <div aria-live="polite" aria-atomic="true">
          <small>
            {floorName} · {step + 1} / {steps.length} · {placeName(end)}
          </small>
          <h2>
            {active.label} · {lengthText(left)}
          </h2>
          <p>
            {next
              ? `${t("Danach", "Next")}: ${next.label}`
              : t("Letzter Abschnitt", "Final segment")}
          </p>
        </div>
        <strong>
          <Arrival seconds={seconds} en={en} /> ·{" "}
          {Math.max(1, Math.ceil(seconds / 60))} min · {lengthText(distance)}
        </strong>
        {follow && note && <small role="status">{note}</small>}
        <div className="group">
          <button className="end-guidance" onClick={finish}>
            {t("Beenden", "Finish")}
          </button>
          {next && (
            <button className="primary" onClick={() => goToStep(step + 1)}>
              {follow
                ? t("Manuell weiter", "Continue manually")
                : t("Weiter", "Next")}
            </button>
          )}
        </div>
        <button onClick={center}>
          {t("Schritt zentrieren", "Center step")}
        </button>
        {follow && (
          <button
            onClick={() => {
              watch(false);
              advance(-1);
              setPoint(undefined);
            }}
          >
            {t("Ortung stoppen", "Stop location")}
          </button>
        )}
      </section>
    );
  }
  return (
    <section className="block route-panel">
      {revisionMessage}
      <div className="row">
        <h2>{end ? `${t("Nach", "To")} ${placeName(end)}` : "Route"}</h2>
        <button aria-label={t("Schließen", "Close")} onClick={close}>
          <X />
        </button>
      </div>
      {result && steps.length > 0 && (
        <>
          <div className="route-summary" aria-live="polite">
            <div>
              <span className="route-criterion">
                {selected
                  ? `Route ${selected + 1} · ${t("Alternative", "Alternate")}`
                  : wishes
                    ? t("Wunschprofil", "Custom preferences")
                    : criteria[profile][0]}
              </span>
              <strong>
                {duration(result.seconds)} · {lengthText(result.meters)}
              </strong>
              <small>
                {demo
                  ? t(
                      "Nur Simulation · kein echter Weg",
                      "Simulation only · not a real route",
                    )
                  : t(
                      "OSM · Wege und Zugänge ungeprüft",
                      "OSM · paths and access unverified",
                    )}
              </small>
            </div>
            <button className="primary" onClick={() => goToStep(0)}>
              {t("Starten", "Start")}
            </button>
          </div>
          {routes && routes.length > 1 && (
            <div
              role="group"
              aria-label={t("Routenvergleich", "Compare routes")}
              className="route-choices"
            >
              {routes.map((r, i) => {
                const stairs = r.legs.some((l) => l.edge.kind === "stairs");
                const lift = r.legs.some((l) => l.edge.kind === "lift");
                const changes = r.legs.filter(
                  (l) =>
                    l.from.level && l.to.level && l.from.level !== l.to.level,
                ).length;
                const indoor = r.legs.reduce(
                  (s, l) =>
                    s + (l.from.level && l.to.level ? l.edge.length : 0),
                  0,
                );
                const modes = [
                  stairs ? t("Treppe", "Stairs") : "",
                  lift ? t("Aufzug", "Lift") : "",
                ].filter(Boolean);
                return (
                  <button
                    key={i}
                    aria-pressed={i === selected}
                    onClick={() => choose(i)}
                  >
                    <span>
                      {i + 1} · {modes.join(" + ") || t("Weg", "Path")}
                    </span>
                    <strong>
                      {duration(r.seconds)} ·{" "}
                      {lengthText(r.meters).replace(" ", "\u00a0")}
                    </strong>
                    <small>
                      {changes}{" "}
                      {t(
                        "Wechsel",
                        changes === 1 ? "floor change" : "floor changes",
                      )}
                      <br />
                      {r.legs.some(
                        (l) => !l.edge.verified && l.edge.provenance !== "demo",
                      )
                        ? t("Ungeprüft", "Unverified")
                        : `${Math.round((indoor / r.meters) * 100)} % ${t("innen", "indoors")}`}
                    </small>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
      {picking ? null : source ? (
        <p>
          {t(
            "Start am nächsten Wegepunkt (max. 25 m)",
            "Start at nearest path node (max. 25 m)",
          )}
        </p>
      ) : (
        field(
          start,
          (id) => {
            watch(false);
            notify("");
            from(id);
          },
          "Start",
        )
      )}
      <div className="row">
        <button
          onClick={() => {
            watch(false);
            setPoint(undefined);
            choose(0);
            advance(-1);
            notify("");
            from("");
            pick(!picking && !point);
            avoid.resetTrip();
          }}
        >
          {picking || point
            ? t("Start manuell wählen", "Select start manually")
            : t("Kartenpunkt", "Map point")}
        </button>
        {!picking && !source && start && (
          <button
            aria-label={t("Tauschen", "Swap")}
            onClick={() => {
              from(end);
              setVia([...via].reverse());
              avoid.resetTrip();
              choose(0);
              to(start);
              advance(-1);
            }}
          >
            <ArrowDownUp />
          </button>
        )}
      </div>
      {!demo && !point && !picking && (
        <button
          aria-pressed={follow}
          onClick={() => {
            from("");
            choose(0);
            advance(-1);
            notify("");
            setPoint(undefined);
            watch(!follow);
            avoid.resetTrip();
          }}
        >
          {follow
            ? t("Ortung stoppen", "Stop location")
            : t("Standort folgen", "Follow location")}
        </button>
      )}
      {via.map((id, i) => (
        <div key={i}>
          {field(
            id,
            (value) => setVia(via.map((v, j) => (j === i ? value : v))),
            `${t("Zwischenziel", "Via")} ${i + 1}`,
          )}
          <button
            onClick={() => {
              setVia(via.filter((_, j) => i !== j));
              choose(0);
              avoid.resetTrip();
            }}
          >
            {t("Zwischenziel entfernen", "Remove stop")} {i + 1}
          </button>
        </div>
      ))}
      {via.length < 3 && (
        <button
          disabled={via.includes("")}
          onClick={() => setVia([...via, ""])}
        >
          {t("Zwischenziel hinzufügen", "Add stop")}
        </button>
      )}
      {field(end, to, t("Ziel", "Destination"))}
      {Number.isFinite(expiry) && (
        <small>
          {t(
            "Zeitweilige Sperrungen laut Kartenstand werden berücksichtigt.",
            "Temporary closures from this map version are respected.",
          )}
        </small>
      )}
      <div
        className="group profiles"
        role="group"
        aria-label={t("Routenprofil", "Route preference")}
        onKeyDown={(e) => {
          if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
          const buttons = Array.from(
            e.currentTarget.querySelectorAll("button"),
          );
          const at = buttons.findIndex((b) => b === e.target);
          if (at < 0) return;
          e.preventDefault();
          buttons[
            (at + (e.key === "ArrowLeft" ? -1 : 1) + buttons.length) %
              buttons.length
          ].focus();
        }}
      >
        {profiles.map((p) => (
          <button
            key={p}
            aria-pressed={profile === p}
            onClick={() => {
              change(p);
              avoid.pause(false);
              choose(0);
              advance(-1);
            }}
          >
            {criteria[p][0]}
          </button>
        ))}
      </div>
      <small aria-live="polite" className="profile-hint">
        {wishes
          ? t(
              "Gewichte ändern die Auswahl, nicht die angezeigte Gehzeit. Teilen ist deaktiviert.",
              "Weights affect selection, not walking time. Sharing disabled.",
            )
          : criteria[profile][1]}
      </small>
      {profile === "standard" && (
        <details>
          <summary>{t("Wunschprofil", "Custom preferences")}</summary>
          <label>
            {t("Je Treppenabschnitt", "Per stair segment")} · +{weights.stairs}{" "}
            s
            <input
              type="range"
              min="0"
              max="120"
              step="10"
              value={weights.stairs}
              onChange={(e) => {
                setWeights({ ...weights, stairs: Number(e.target.value) });
                choose(0);
              }}
            />
          </label>
          <label>
            {t(
              "Je Meter ohne Überdachungsnachweis",
              "Per metre without confirmed cover",
            )}{" "}
            · +{weights.uncovered} s
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={weights.uncovered}
              onChange={(e) => {
                setWeights({ ...weights, uncovered: Number(e.target.value) });
                choose(0);
              }}
            />
          </label>
        </details>
      )}
      <Avoid
        data={data}
        en={en}
        state={avoid}
        route={result}
        conflict={!!current?.conflict}
        reset={() => choose(0)}
      />
      <div aria-live="polite">
        {note && <p>{note}</p>}
        {source && !origin ? (
          <p>
            {t(
              "Kein naher Außenweg. Wähle einen Eingang als Start.",
              "No nearby path. Choose an entrance.",
            )}
          </p>
        ) : request && !current ? (
          <p>{t("Berechne Wege …", "Finding routes…")}</p>
        ) : current && !routes ? (
          <p>
            {t("Routenberechnung fehlgeschlagen.", "Route calculation failed.")}
          </p>
        ) : origin && goal && !result && !current?.conflict ? (
          <p>
            {profile === "stepfree"
              ? t(
                  "Keine stufenlose Route belegt. Breite, Zugang oder Aufzug fehlen.",
                  "No verified step-free route. Check width, access or lift.",
                )
              : t(
                  "Kein verbundener Weg. Anderen Start wählen.",
                  "No connected path. Choose another start.",
                )}
          </p>
        ) : (
          result &&
          !result.legs.length && (
            <strong>
              {t("Start und Ziel sind gleich.", "Already there.")}
            </strong>
          )
        )}
      </div>
      {result && !!steps.length && (
        <>
          <div className="chipbar">
            {levels.map((l) => (
              <button
                key={l ?? "outside"}
                aria-pressed={floor === l}
                onClick={() => level(l)}
              >
                {l
                  ? t("Etage ", "Floor ") +
                    data.levels.find((x) => x.id === l)?.ordinal
                  : t("Draußen", "Outside")}
              </button>
            ))}
          </div>
          <ol className="list">
            {steps.map((s, i) => (
              <li key={i}>
                <button className="result" onClick={() => goToStep(i)}>
                  {i + 1}. {s.label} · {lengthText(s.length)}
                </button>
              </li>
            ))}
          </ol>
          {!source && rules.length > 0 && !paused && (
            <small>
              {t(
                "Teilen ist mit persönlichen Ausschlüssen deaktiviert.",
                "Sharing is disabled with personal exclusions.",
              )}
            </small>
          )}
          {!source && !wishes && (!rules.length || paused) && (
            <Share
              key={JSON.stringify([start, via, end, profile, selected])}
              en={en}
              demo={demo}
              label={[start, ...via.filter(Boolean), end]
                .map(placeName)
                .join(" → ")}
              url={`${location.origin}/route?${new URLSearchParams({ from: start, to: end, profile, ...(selected ? { variant: String(selected) } : {}), ...(demo ? { demo: "" } : {}) })}${via
                .filter(Boolean)
                .map((id) => `&via=${encodeURIComponent(id)}`)
                .join("")}`}
            />
          )}
        </>
      )}
    </section>
  );
}
