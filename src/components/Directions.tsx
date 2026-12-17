"use client";
import { useEffect, useMemo, useState } from "react";
import { instructions, nearest, route, type Profile } from "@/lib/routing";
import type { Campus, Place, Point } from "@/lib/model";
import { ArrowDownUp, X } from "lucide-react";
import { Share } from "./Share";

export function Directions({
  data,
  en,
  destination,
  close,
  draw,
  pick,
  picking,
  point,
  floor,
  level,
}: {
  data: Campus;
  en: boolean;
  destination: Place;
  close: () => void;
  draw: (lines?: Point[][]) => void;
  pick: (active: boolean) => void;
  picking: boolean;
  point?: Point;
  floor?: string;
  level: (f?: string) => void;
}) {
  const t = (de: string, eng: string) => (en ? eng : de);
  const demo = data.provenance === "demo";
  const params = new URLSearchParams(location.search);
  const [start, from] = useState(params.get("from") ?? (demo ? "bus" : ""));
  const [end, to] = useState(destination.id);
  const [profile, change] = useState<Profile>(
    params.get("profile") === "stepfree"
      ? "stepfree"
      : params.get("profile") === "covered"
        ? "covered"
        : "standard",
  );
  const [note, notify] = useState("");
  const [local, setPoint] = useState<Point>();
  const [step, advance] = useState(-1);
  const [follow, watch] = useState(false);
  const options = data.places.filter((p) => p.node);
  const placeName = (id: string) => {
    const p = options.find((p) => p.id === id);
    if (!p) return id;
    return p.kind === "room" ? p.code : en ? p.en : p.name;
  };
  const source = local ?? point;
  const { origin, goal, result } = useMemo(() => {
    const a = source
      ? nearest(data, source)?.id
      : data.places.find((p) => p.id === start)?.node;
    const b = data.places.find((p) => p.id === end)?.node;
    return {
      origin: a,
      goal: b,
      result: a && b ? route(data, a, b, profile) : null,
    };
  }, [data, source, start, end, profile]);
  const steps = result ? instructions(data, result, en) : [];
  const levels = [
    ...new Set(result?.legs.flatMap((l) => [l.from.level, l.to.level])),
  ];
  useEffect(() => {
    draw(
      result?.legs
        .filter(
          (l) => l.from.level === floor || (l.to.level === floor && !!floor),
        )
        .map((l) => [l.from.position, l.to.position]),
    );
    return () => draw(undefined);
  }, [draw, result, floor]);
  useEffect(() => {
    if (!follow || demo) return;
    const stop = () => {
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
      ({ coords }) => {
        if (coords.accuracy > 25) {
          notify(en ? "Location too imprecise." : "Standort zu ungenau.");
          setPoint(undefined);
          return;
        }
        notify("");
        setPoint([coords.longitude, coords.latitude]);
      },
      stop,
      { enableHighAccuracy: true, timeout: 10000 },
    );
    return () => navigator.geolocation.clearWatch(id);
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
  return (
    <section className="block">
      <div className="row">
        <h2>Route</h2>
        <button aria-label={t("Schließen", "Close")} onClick={close}>
          <X />
        </button>
      </div>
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
            advance(-1);
            notify("");
            from("");
            pick(!picking && !point);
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
            advance(-1);
            notify("");
            setPoint(undefined);
            watch(!follow);
          }}
        >
          {follow
            ? t("Ortung stoppen", "Stop location")
            : t("Standort folgen", "Follow location")}
        </button>
      )}
      {field(end, to, t("Ziel", "Destination"))}
      <div className="group">
        {(["standard", "stepfree", "covered"] as const).map((p, i) => (
          <button
            key={p}
            aria-pressed={profile === p}
            onClick={() => {
              change(p);
              advance(-1);
            }}
          >
            {
              [
                "Standard",
                t("Barrierefrei", "Step-free"),
                t("Überdacht", "Covered"),
              ][i]
            }
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {note && <p>{note}</p>}
        {source && !origin ? (
          <p>
            {t(
              "Kein naher Außenweg. Wähle einen Eingang als Start.",
              "No nearby path. Choose an entrance.",
            )}
          </p>
        ) : origin && goal && !result ? (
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
          result && (
            <strong>
              {result.legs.length
                ? `${Math.ceil(result.seconds / 60)} min · ${Math.round(result.meters)} m`
                : t("Start und Ziel sind gleich.", "Already there.")}
            </strong>
          )
        )}
      </div>
      {result && !!steps.length && (
        <>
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
          <button
            className="primary"
            onClick={() => {
              const s = step + 1 >= steps.length ? -1 : step + 1;
              advance(s);
              level(steps[s]?.level);
            }}
          >
            {step < 0
              ? t("Starten", "Start")
              : step + 1 === steps.length
                ? t("Beenden", "Finish")
                : t("Weiter", "Next")}
          </button>
          <ol className="list">
            {steps.map((s, i) => (
              <li key={i}>
                <button
                  className="result"
                  aria-current={step === i ? "step" : undefined}
                  onClick={() => {
                    advance(i);
                    level(s.level);
                  }}
                >
                  {i + 1}. {s.label} · {Math.round(s.length)} m
                </button>
              </li>
            ))}
          </ol>
          {!source && (
            <Share
              key={JSON.stringify([start, end, profile])}
              en={en}
              demo={demo}
              label={`${placeName(start)} → ${placeName(end)}`}
              url={`${location.origin}/route?${new URLSearchParams({ from: start, to: end, profile, ...(demo ? { demo: "" } : {}) })}`}
            />
          )}
        </>
      )}
    </section>
  );
}
