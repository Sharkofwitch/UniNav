"use client";
import { useState } from "react";
import { Sun, Moon, Monitor, Search, Navigation, Star } from "lucide-react";
import { Sheet } from "@/components/Sheet";
export default function Gallery() {
  const [mode, set] = useState("auto"),
    [saved, save] = useState(false),
    [query, search] = useState("");
  return (
    <main className="stage" data-theme={mode}>
      <Sheet>
        <div className="row">
          <h1>UniNav</h1>
          <span className="badge">Galerie</span>
        </div>
        <div className="group">
          {[Sun, Moon, Monitor].map((Icon, i) => (
            <button
              key={i}
              aria-pressed={mode === ["light", "dark", "auto"][i]}
              onClick={() => set(["light", "dark", "auto"][i])}
            >
              <Icon size={18} />
              {["Hell", "Dunkel", "Auto"][i]}
            </button>
          ))}
        </div>
        <label className="field">
          <Search />
          <input
            type="search"
            aria-label="Komponenten filtern"
            placeholder="Komponenten filtern"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        {["Ortskarte", "Favorit", "Leerzustand"]
          .filter((t) => t.toLowerCase().includes(query.toLowerCase()))
          .map((t) => (
            <section className="block" key={t}>
              <h2>{t}</h2>
              {t === "Favorit" ? (
                <button
                  className="primary"
                  aria-pressed={saved}
                  onClick={() => save(!saved)}
                >
                  <Star fill={saved ? "currentColor" : "none"} />
                  {saved ? "Gemerkt" : "Merken"}
                </button>
              ) : t === "Ortskarte" ? (
                <div className="row">
                  <strong>O2.267</strong>
                  <span className="badge">Demo</span>
                  <button disabled>
                    <Navigation />
                    Route
                  </button>
                </div>
              ) : (
                <p>Für diesen Ort gibt es noch keinen Rundumblick.</p>
              )}
            </section>
          ))}
        {!/ortskarte|favorit|leerzustand/.test(query.toLowerCase()) &&
          query &&
          !["Ortskarte", "Favorit", "Leerzustand"].some((t) =>
            t.toLowerCase().includes(query.toLowerCase()),
          ) && <p>Keine passende Komponente.</p>}
      </Sheet>
    </main>
  );
}
