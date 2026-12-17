import { useEffect, useState, useRef } from "react";
import {
  activeRules,
  avoidKinds,
  midnight,
  parseRules,
  type Rule,
} from "@/lib/avoid";
import type { Campus, Edge } from "@/lib/model";
import type { Route } from "@/lib/routing";

export function useAvoid(data: Campus, navigating: boolean) {
  const key = `uninav:avoid:v1:${data.id}`;
  const [rules, setRules] = useState<Rule[]>(() => {
    try {
      return parseRules(data, localStorage.getItem(key) ?? "[]", Date.now());
    } catch {
      return [];
    }
  });
  const [previous, savePrevious] = useState<Rule[]>();
  const [paused, pause] = useState(false);
  const [failed, fail] = useState(false);
  useEffect(() => {
    // Keep an active step sequence stable until the next planning session.
    if (navigating) return;
    const next = Math.min(...rules.map((r) => r.expires || Infinity));
    if (!Number.isFinite(next)) return;
    const timer = setTimeout(
      () => setRules((old) => activeRules(old, Date.now())),
      Math.max(0, next - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [rules, navigating]);
  function update(next: Rule[], undo = false) {
    const valid = activeRules(next, Date.now());
    savePrevious(undo ? undefined : rules);
    setRules(valid);
    pause(false);
    try {
      localStorage.setItem(
        key,
        JSON.stringify(valid.filter((r) => r.expires !== 0)),
      );
      fail(false);
    } catch {
      fail(true);
    }
  }
  function resetTrip() {
    setRules((old) => old.filter((r) => r.expires !== 0));
    savePrevious(undefined);
    pause(false);
  }
  return { rules, previous, paused, pause, failed, update, resetTrip };
}

export function Avoid({
  data,
  en,
  route,
  state,
  conflict,
  reset,
}: {
  data: Campus;
  en: boolean;
  route?: Route;
  state: ReturnType<typeof useAvoid>;
  conflict: boolean;
  reset: () => void;
}) {
  const { rules, previous, paused, pause, failed, update } = state;
  const t = (de: string, eng: string) => (en ? eng : de);
  const [open, show] = useState(false);
  const [scope, setScope] = useState("trip");
  const notice = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (conflict) notice.current?.scrollIntoView({ block: "start" });
  }, [conflict]);
  const names: Record<Edge["kind"], string> = {
    stairs: t("Treppen", "Stairs"),
    lift: t("Aufzüge", "Lifts"),
    ramp: t("Rampen", "Ramps"),
    path: t("Weg", "Path"),
    door: t("Tür", "Door"),
    hall: t("Flur", "Hall"),
  };
  const describe = (edge: Edge) =>
    `${names[edge.kind]} · ${Math.round(edge.length)} m`;
  const expires = (value: string, now: number) =>
    value === "trip" ? 0 : value === "day" ? midnight(now) : null;
  const durations = (
    <>
      <option value="trip">{t("Diese Route", "This trip")}</option>
      <option value="day">{t("Bis Mitternacht", "Until midnight")}</option>
      <option value="always">{t("Dauerhaft", "Until removed")}</option>
    </>
  );
  const available = (target: string) => !rules.some((r) => r.target === target);
  const legs =
    route?.legs
      .map(({ edge }, i) => ({ edge, target: `edge:${edge.id}`, i }))
      .filter((l) => available(l.target)) ?? [];
  const kinds = avoidKinds.filter(available);
  const areas = data.places.map((p) => ({
    target: `area:${p.id}`,
    label: `${en ? p.en : p.name} · 25 m · ${t("alle Etagen", "all floors")}`,
  }));
  return (
    <section className="avoid">
      <button aria-expanded={open} onClick={() => show(!open)}>
        {t("Wege meiden", "Avoid routes")} ·{" "}
        {paused ? t("Pausiert", "Paused") : rules.length} {open ? "−" : "+"}
      </button>
      {failed && (
        <p role="alert">
          {t(
            "Speichern fehlgeschlagen. Änderungen gelten nur hier.",
            "Could not save. Changes apply here only.",
          )}
        </p>
      )}
      {conflict && (
        <p role="status" ref={notice}>
          {t(
            "Deine Regeln blockieren alle passenden Wege.",
            "Your rules block every matching route.",
          )}
        </p>
      )}
      {(conflict || paused) && (
        <button
          onClick={() => {
            pause(!paused);
            reset();
          }}
        >
          {paused
            ? t("Regeln wieder anwenden", "Restore rules")
            : t(
                "Eigene Regeln einmal aussetzen",
                "Ignore my rules for this trip",
              )}
        </button>
      )}
      {open && (
        <>
          {rules.map((r) => {
            const edge = r.target.startsWith("edge:")
              ? data.edges.find((e) => e.id === r.target.slice(5))
              : undefined;
            const label = edge
              ? `${describe(edge)} · ${edge.id}`
              : (areas.find((a) => a.target === r.target)?.label ??
                names[r.target as Edge["kind"]]);
            return (
              <div key={r.target} className="rule">
                <strong>{label}</strong>
                <select
                  aria-label={`${t("Dauer", "Duration")}: ${label}`}
                  value={
                    r.expires === 0
                      ? "trip"
                      : r.expires === null
                        ? "always"
                        : "day"
                  }
                  onChange={(event) => {
                    const until = expires(event.target.value, Date.now());
                    update(
                      rules.map((x) =>
                        x === r ? { ...r, expires: until } : x,
                      ),
                    );
                    reset();
                  }}
                >
                  {durations}
                </select>
                <button
                  aria-label={`${t("Entfernen", "Remove")}: ${label}`}
                  onClick={() => {
                    update(rules.filter((x) => x !== r));
                    reset();
                  }}
                >
                  {t("Entfernen", "Remove")}
                </button>
              </div>
            );
          })}
          {previous && (
            <button
              onClick={() => {
                update(previous, true);
                reset();
              }}
            >
              {t("Rückgängig", "Undo")}
            </button>
          )}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const target = new FormData(event.currentTarget).get("target");
              if (typeof target !== "string" || !target || !available(target))
                return;
              update([
                ...rules,
                {
                  target,
                  expires: expires(scope, Date.now()),
                },
              ]);
              reset();
            }}
          >
            <label>
              {t("Was meiden?", "What to avoid?")}
              <select
                name="target"
                key={JSON.stringify([route?.legs.map((l) => l.edge.id), rules])}
                required
                defaultValue=""
              >
                <option value="" disabled>
                  {t("Typ oder Abschnitt wählen", "Choose type or segment")}
                </option>
                {kinds.map((k) => (
                  <option key={k} value={k}>
                    {names[k]}
                  </option>
                ))}
                {!!legs.length && (
                  <optgroup
                    label={t(
                      "Abschnitte in Laufrichtung",
                      "Segments in walking order",
                    )}
                  >
                    {legs.map(({ edge, target, i }) => (
                      <option key={i} value={target}>
                        {i + 1}. {describe(edge)} · {edge.id}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label={t("Bereich um Ort", "Area around place")}>
                  {areas
                    .filter((a) => available(a.target))
                    .map((a) => (
                      <option key={a.target} value={a.target}>
                        {a.label}
                      </option>
                    ))}
                </optgroup>
              </select>
            </label>
            <label>
              {t("Gültigkeit", "Duration")}
              <select value={scope} onChange={(e) => setScope(e.target.value)}>
                {durations}
              </select>
            </label>
            <button
              type="submit"
              disabled={
                !kinds.length &&
                !legs.length &&
                !areas.some((a) => available(a.target))
              }
            >
              {t("Regel hinzufügen", "Add rule")}
            </button>
          </form>
          <small>
            {t(
              "Nur auf diesem Gerät. Abschnitte gelten in beiden Richtungen.",
              "Only on this device. Segments apply in both directions.",
            )}
          </small>
        </>
      )}
    </section>
  );
}
