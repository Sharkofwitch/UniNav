import { useState } from "react";
import type { Campus, Edge } from "@/lib/model";

type Props = {
  data: Campus;
  update: (next: Campus) => void;
  report: (message: string) => void;
};
export function EdgeEditor({ data, update, report }: Props) {
  const [id, select] = useState("");
  const edge = data.edges.find((e) => e.id === id) ?? data.edges[0];
  if (!edge) return null;
  function change(patch: Partial<Edge>) {
    update({
      ...data,
      edges: data.edges.map((e) => (e === edge ? { ...e, ...patch } : e)),
    });
  }
  function closeUntil(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const until = new Date(
      String(new FormData(event.currentTarget).get("until")),
    ).getTime();
    if (!Number.isFinite(until) || until <= Date.now()) {
      report("Bitte einen zukünftigen Zeitpunkt wählen.");
      return;
    }
    change({ closedUntil: until });
  }
  return (
    <details>
      <summary>Abschnitt bearbeiten oder sperren</summary>
      <label>
        Abschnitt
        <select value={edge.id} onChange={(e) => select(e.target.value)}>
          {data.edges.map((e) => (
            <option key={e.id} value={e.id}>
              {e.id} · {e.from} → {e.to}
            </option>
          ))}
        </select>
      </label>
      <p>
        {edge.from} → {edge.to} · {Math.round(edge.length)} m
      </p>
      <label>
        Länge in Metern
        <input
          type="number"
          min="0.01"
          step="any"
          value={edge.length || ""}
          onChange={(e) => change({ length: Number(e.target.value) })}
        />
      </label>
      <button
        onClick={() => {
          if (confirm(`${edge.id} aus dem Entwurf entfernen?`))
            update({ ...data, edges: data.edges.filter((e) => e !== edge) });
        }}
      >
        Abschnitt entfernen
      </button>
      <label>
        Breite in cm (leer bei unbekannter Breite)
        <input
          type="number"
          min="1"
          value={edge.width ?? ""}
          onChange={(e) =>
            change({
              width: e.target.value === "" ? undefined : e.target.valueAsNumber,
            })
          }
        />
      </label>
      {(
        [
          ["stepFree", "Stufenlos"],
          ["covered", "Überdacht"],
          ["oneWay", "Nur in Pfeilrichtung"],
        ] as const
      ).map(([field, label]) => (
        <label key={field} className="row">
          <input
            type="checkbox"
            checked={!!edge[field]}
            disabled={field === "stepFree" && edge.kind === "stairs"}
            onChange={(e) => change({ [field]: e.target.checked })}
          />
          {label}
        </label>
      ))}
      <h3>Zeitweilige Wegsperrung</h3>
      <p>
        Wirksam nach Veröffentlichung und Aktualisierung der Karte. Ortszeit
        dieses Geräts.
      </p>
      <form key={edge.id} onSubmit={closeUntil}>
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
            {e.id} · {new Date(e.closedUntil!).toLocaleString()} · Sperrung
            entfernen
          </button>
        ))}
    </details>
  );
}
