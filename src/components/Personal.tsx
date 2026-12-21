import { useEffect, useRef, useState } from "react";
import {
  appearance,
  decodePersonal,
  lookLink,
  type Personal,
} from "@/lib/personal";
import { profiles } from "@/lib/routing";
import { activeRules } from "@/lib/avoid";
import type { Campus, Place } from "@/lib/model";
import { Share } from "./Share";
import { categories, feedbackLabels } from "@/lib/feedback";

function Feedback({ campus, en }: { campus: string; en: boolean }) {
  const t = (de: string, eng: string) => (en ? eng : de);
  const [category, choose] = useState("");
  const [state, set] = useState<"idle" | "pending" | "sent" | "error">("idle");
  async function submit() {
    if (!category || state === "pending" || state === "sent") return;
    set("pending");
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-store",
        headers: { "Content-Type": "application/json", "X-UniNav": "1" },
        body: JSON.stringify({ campus, category }),
        signal: AbortSignal.timeout(6000),
      });
      set(response.status === 204 ? "sent" : "error");
    } catch {
      set("error");
    }
  }
  return (
    <details>
      <summary>{t("Freiwillige Rückmeldung", "Optional feedback")}</summary>
      <p>
        {t(
          "Erst beim Senden werden Kartendatensatz und Kategorie übertragen. Die App zählt nur Summen, ohne Ort, Suchtext oder Kennung.",
          "Only the map dataset and category are submitted when you send. The app counts totals without locations, search terms or identifiers.",
        )}
      </p>
      <label>
        {t("Kategorie", "Category")}
        <select
          value={category}
          disabled={state === "pending" || state === "sent"}
          onChange={(e) => {
            choose(e.target.value);
            set("idle");
          }}
        >
          <option value="">{t("Bitte auswählen", "Choose one")}</option>
          {categories.map((key) => (
            <option key={key} value={key}>
              {feedbackLabels[key][en ? 1 : 0]}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        disabled={!category || state === "pending" || state === "sent"}
        onClick={submit}
      >
        {t("Rückmeldung senden", "Send feedback")}
      </button>
      <p role="status">
        {state === "sent"
          ? t("Rückmeldung gezählt.", "Feedback counted.")
          : state === "error"
            ? t(
                "Versand nicht bestätigt. Keine automatische Wiederholung.",
                "Delivery unconfirmed. No automatic retry.",
              )
            : state === "pending"
              ? t("Wird gesendet …", "Sending…")
              : ""}
      </p>
    </details>
  );
}

export default function Preferences({
  data,
  en,
  current,
  save,
  close,
  select,
  place,
  feedback,
}: {
  data: Campus;
  feedback?: boolean;
  en: boolean;
  current: Personal;
  save: (v: Personal) => boolean;
  close: () => void;
  select: (p: Place) => void;
  place?: Place;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const t = (de: string, eng: string) => (en ? eng : de);
  const [v, set] = useState(current);
  const [preview, review] = useState<Personal>();
  const importId = useRef(0);
  const [error, warn] = useState("");
  const look = lookLink(location.hash);
  const name = t("Einstellungen", "Settings");
  function update(patch: Partial<Personal>) {
    set({ ...v, ...patch });
  }
  const entry = v.entries.find((x) => x.id === place?.id);
  function edit(patch: { note?: string; collection?: string }) {
    if (!place) return;
    const changed = {
      id: place.id,
      collection: "",
      note: "",
      ...entry,
      ...patch,
    };
    const entries = v.entries.filter((x) => x.id !== place.id);
    if (changed.note || changed.collection) entries.push(changed);
    update({ entries });
  }
  function download() {
    const a = document.createElement("a");
    a.download = `uninav-${v.campus}.json`;
    a.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify({
            ...v,
            avoid: activeRules(v.avoid ?? [], Date.now()),
          }),
        ],
        { type: "application/json" },
      ),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const title = (p: Place) => (p.kind === "room" ? p.code : en ? p.en : p.name);
  const groups = [...new Set(v.entries.map((e) => e.collection))];
  return (
    <dialog
      ref={dialog}
      onClose={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="share-sheet personal-settings"
      aria-label={name}
    >
      <header className="row">
        <h2>{place ? title(place) : name}</h2>
        <button onClick={close}>{t("Abbrechen", "Cancel")}</button>
      </header>
      {place ? (
        <>
          <label>
            {t("Sammlung", "Collection")}
            <input
              maxLength={60}
              value={entry?.collection ?? ""}
              onChange={(e) => edit({ collection: e.target.value })}
              list="collections"
            />
          </label>
          <datalist id="collections">
            {groups.filter(Boolean).map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
          <label>
            {t("Private Notiz", "Private note")}
            <textarea
              rows={4}
              maxLength={500}
              value={entry?.note ?? ""}
              onChange={(e) => edit({ note: e.target.value })}
            />
          </label>
          <label className="row">
            {t("Als Zuhause festlegen", "Set as home")}
            <input
              type="checkbox"
              checked={v.home === place.id}
              onChange={(e) =>
                update({ home: e.target.checked ? place.id : "" })
              }
            />
          </label>
        </>
      ) : (
        <>
          {look && (
            <button onClick={() => update(look)}>
              {t("Geteilte Darstellung übernehmen", "Use shared appearance")}
            </button>
          )}
          <label>
            {t("Farbschema", "Theme")}
            <select
              value={v.theme}
              onChange={(e) =>
                update({ theme: e.target.value as Personal["theme"] })
              }
            >
              {["auto", "light", "dark"].map((x, i) => (
                <option value={x} key={x}>
                  {
                    (en
                      ? ["System", "Light", "Dark"]
                      : ["System", "Hell", "Dunkel"])[i]
                  }
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("Akzent", "Accent")}
            <select
              value={v.accent}
              onChange={(e) =>
                update({ accent: e.target.value as Personal["accent"] })
              }
            >
              {["blue", "purple", "green"].map((x, i) => (
                <option value={x} key={x}>
                  {
                    (en
                      ? ["Blue", "Purple", "Green"]
                      : ["Blau", "Violett", "Grün"])[i]
                  }
                </option>
              ))}
            </select>
          </label>
          <label className="row">
            {t("Größere Schrift", "Larger text")}
            <input
              type="checkbox"
              checked={v.large}
              onChange={(e) => update({ large: e.target.checked })}
            />
          </label>
          <label className="row">
            {t("Transparenz reduzieren", "Reduce transparency")}
            <input
              type="checkbox"
              checked={v.opaque}
              onChange={(e) => update({ opaque: e.target.checked })}
            />
          </label>
          <label className="row">
            {t("Kompakte Listen", "Compact lists")}
            <input
              type="checkbox"
              checked={!!v.compact}
              onChange={(e) => update({ compact: e.target.checked })}
            />
          </label>
          <label>
            {t("Routenentfernungen", "Route distances")}
            <select
              value={v.units ?? "m"}
              onChange={(e) =>
                update({ units: e.target.value === "ft" ? "ft" : "m" })
              }
            >
              <option value="m">{t("Meter", "Metres")}</option>
              <option value="ft">{t("Fuß", "Feet")}</option>
            </select>
          </label>
          {data.provenance !== "demo" && (
            <label>
              {t(
                "Vorgabe für neue Live-Gruppen",
                "Default for new live groups",
              )}
              <select
                value={v.liveDuration ?? 3600}
                onChange={(e) =>
                  update({ liveDuration: Number(e.target.value) })
                }
              >
                <option value={900}>15 min</option>
                <option value={3600}>1 h</option>
                <option value={0}>
                  {t("Bis Mitternacht", "Until midnight")}
                </option>
                <option value={86400}>24 h</option>
              </select>
            </label>
          )}
          <label>
            {t("Gehgeschwindigkeit", "Walking speed")}
            <select
              value={v.speed}
              onChange={(e) => update({ speed: Number(e.target.value) })}
            >
              {[0, 0.8, 1, 1.3, 1.6].map((s) => (
                <option key={s} value={s}>
                  {s ? `${s} m/s` : t("Je nach Profil", "Profile default")}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("Bevorzugtes Profil", "Preferred profile")}
            <select
              value={v.profile}
              onChange={(e) =>
                update({ profile: e.target.value as Personal["profile"] })
              }
            >
              {profiles.map((p, i) => (
                <option key={p} value={p}>
                  {
                    (en
                      ? [
                          "Fastest",
                          "Shortest",
                          "Simplest",
                          "Relaxed",
                          "Covered",
                          "Step-free",
                        ]
                      : [
                          "Schnellste",
                          "Kürzeste",
                          "Einfachste",
                          "Gemütlich",
                          "Überdacht",
                          "Barrierefrei",
                        ])[i]
                  }
                </option>
              ))}
            </select>
          </label>
          <details>
            <summary>
              {t("Sammlungen & Notizen", "Collections & notes")} ·{" "}
              {v.entries.length}
            </summary>
            {groups.map((g) => (
              <section key={g}>
                <h3>{g || t("Notizen", "Notes")}</h3>
                {v.entries
                  .filter((x) => x.collection === g)
                  .map((x) => {
                    const item = data.places.find((p) => p.id === x.id)!;
                    return (
                      <button
                        key={x.id}
                        onClick={() => {
                          close();
                          select(item);
                        }}
                      >
                        {title(item)} · {x.note}
                      </button>
                    );
                  })}
              </section>
            ))}
          </details>
          {feedback && <Feedback campus={data.id} en={en} />}
          <details>
            <summary>{t("Daten und Teilen", "Data and sharing")}</summary>
            <p>
              {t(
                "Die Datei enthält Kartenoptionen, gespeicherte Wegsperren, Zuhause, Favoriten und Notizen im Klartext. Der Link teilt nur die Darstellung.",
                "The file includes map settings, saved exclusions, home, favorites and notes in plain text. The link only shares appearance.",
              )}
            </p>
            <button onClick={download}>
              {t("JSON exportieren", "Export JSON")}
            </button>
            <label>
              {t("JSON importieren", "Import JSON")}
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  const id = ++importId.current;
                  review(undefined);
                  warn("");
                  if (!file) return;
                  try {
                    if (file.size > 1000000) throw Error();
                    const decoded = decodePersonal(await file.text(), data);
                    if (id === importId.current) review(decoded);
                  } catch {
                    if (id !== importId.current) return;
                    warn(
                      t(
                        "Ungültige Datei oder falscher Campus.",
                        "Invalid file or wrong campus.",
                      ),
                    );
                  }
                }}
              />
            </label>
            {preview && (
              <button
                onClick={() => {
                  set({ map: v.map, avoid: v.avoid, ...preview });
                  review(undefined);
                }}
              >
                {t("Entwurf ersetzen", "Replace draft")}:{" "}
                {preview.favorites.length} {t("Favoriten", "favorites")},{" "}
                {preview.entries.length} {t("Einträge", "entries")}
                {preview.avoid &&
                  ` · ${preview.avoid.length} ${t("Wegsperren", "exclusions")}`}
                {preview.map && ` · ${t("Karte", "Map")} ${preview.map.pitch}°`}
              </button>
            )}
            <Share
              label={t("Nur Darstellung", "Appearance only")}
              en={en}
              demo={data.provenance === "demo"}
              url={`${location.origin}/app${data.provenance === "demo" ? "?demo" : ""}#look=${encodeURIComponent(JSON.stringify(appearance(v)))}`}
              key={JSON.stringify(appearance(v))}
            />
          </details>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button
        className="primary"
        onClick={() => {
          if (save(v)) close();
          else warn(t("Speichern fehlgeschlagen.", "Save failed."));
        }}
      >
        {t("Speichern", "Save")}
      </button>
    </dialog>
  );
}
