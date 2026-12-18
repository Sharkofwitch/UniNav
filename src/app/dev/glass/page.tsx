"use client";

import { useRef, useState } from "react";
import { Glass, GlassProvider, useGlassStatus } from "@/components/glass";
import type { Tier } from "@/components/glass/optics";
import styles from "./lab.module.css";
import { PanTest } from "./PanTest";

const scenes = {
  light: [
    "Karte · Hell",
    "url(/overview-light.svg)",
    "© OpenStreetMap-Mitwirkende",
  ],
  dark: [
    "Karte · Dunkel",
    "url(/overview-dark.svg)",
    "© OpenStreetMap-Mitwirkende",
  ],
  aerial: ["Luftbild", "url(/campus-dop.jpg)", "Geobasis NRW · dl-de/zero-2-0"],
  photo: ["Panorama", "url(/demo.webp)", "Demo · Poly Haven · CC0"],
  gradient: ["Verlauf", "linear-gradient(135deg,#62ceef,#643ab5)", ""],
  white: ["Weiß", "#fff", ""],
  black: ["Schwarz", "#000", ""],
};
const materials = {
  regular: "Standard",
  clear: "Klar",
  tinted: "Getönt",
  solid: "Opak",
} as const;
const defaults = { blur: 16, tint: 52, lens: 14, outline: 80, radius: 28 };
const ranges = [
  ["blur", "Unschärfe", 0, 36, " px"],
  ["tint", "Tönung", 4, 72, " %"],
  ["lens", "Brechung", 0, 32, " px"],
  ["outline", "Kontur", 0, 100, " %"],
  ["radius", "Radius", 12, 40, " px"],
] as const;
const keys = <T extends object>(obj: T) => Object.keys(obj) as (keyof T)[];
const tiers = {
  auto: "Automatisch",
  high: "Hoch",
  balanced: "Ausgewogen",
  simple: "Einfach",
};
function Status() {
  const { tier, fps } = useGlassStatus();
  return (
    <output>
      Aktiv: {tiers[tier]}
      {fps && ` · Kurztest beim Start: ${fps.replace(".", ",")} fps`}
    </output>
  );
}

export default function Lab() {
  const [scene, setScene] = useState<keyof typeof scenes>("aerial");
  const [quality, setQuality] = useState<Tier | "auto">("auto");
  const [theme, setTheme] = useState("auto");
  const [opaque, setOpaque] = useState(false);
  const [contrast, setContrast] = useState(false);
  const [motion, setMotion] = useState(false);
  const [values, setValues] = useState(defaults);
  const [running, setRunning] = useState(false);
  const backdrop = useRef<HTMLDivElement>(null);
  const pan = useRef({ x: 0, y: 0, startX: 0, startY: 0 });
  function move(el: HTMLElement, x: number, y: number) {
    if (!backdrop.current) return;
    const limit = (v: number, size: number) =>
      Math.max(-size / 4, Math.min(v, size / 4));
    const pos = pan.current;
    pos.x = limit(x, el.clientWidth);
    pos.y = limit(y, el.clientHeight);
    backdrop.current.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
  }
  function center() {
    pan.current.x = pan.current.y = 0;
    backdrop.current?.style.removeProperty("transform");
  }
  const [, background, source] = scenes[running ? "light" : scene];
  return (
    <GlassProvider
      {...(running ? defaults : values)}
      quality={quality}
      opaque={opaque || contrast}
      reduceMotion={motion}
    >
      <main className={styles.stage} data-theme={theme}>
        <section
          className={styles.preview}
          tabIndex={running ? -1 : 0}
          aria-label="Materialvergleich. Hintergrund mit Pfeiltasten verschieben, mit Pos1 zentrieren."
          onKeyDown={(e) => {
            if (running || e.altKey || e.ctrlKey || e.metaKey) return;
            const { x, y } = pan.current;
            switch (e.key) {
              case "ArrowLeft":
                move(e.currentTarget, x - 32, y);
                break;
              case "ArrowRight":
                move(e.currentTarget, x + 32, y);
                break;
              case "ArrowUp":
                move(e.currentTarget, x, y - 32);
                break;
              case "ArrowDown":
                move(e.currentTarget, x, y + 32);
                break;
              case "Home":
                center();
                break;
              default:
                return;
            }
            e.preventDefault();
          }}
          onPointerDown={(e) => {
            if (running || !e.isPrimary || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const pos = pan.current;
            pos.startX = e.clientX - pos.x;
            pos.startY = e.clientY - pos.y;
          }}
          onPointerMove={(e) => {
            if (
              !e.currentTarget.hasPointerCapture(e.pointerId) ||
              !backdrop.current
            )
              return;
            const pos = pan.current;
            move(
              e.currentTarget,
              e.clientX - pos.startX,
              e.clientY - pos.startY,
            );
          }}
        >
          <div
            ref={backdrop}
            data-backdrop=""
            className={styles.map}
            style={{ background: `${background} center / cover no-repeat` }}
          />
          <div className={styles.grid}>
            {keys(materials).map((variant) => (
              <Glass key={variant} variant={variant} className={styles.sample}>
                <span data-ink="">{materials[variant]}</span>
              </Glass>
            ))}
          </div>
          {source && <small>{source}</small>}
        </section>
        <aside className={styles.panel}>
          <div inert={running}>
            <h1>Glas-Labor</h1>
            <div className={styles.modes} role="group" aria-label="Darstellung">
              {Object.entries({
                auto: "System",
                light: "Hell",
                dark: "Dunkel",
              }).map(([id, name]) => (
                <button
                  key={id}
                  aria-pressed={theme === id}
                  onClick={() => setTheme(id)}
                >
                  {name}
                </button>
              ))}
            </div>
            <label>
              Hintergrund
              <select
                id="scene"
                value={scene}
                onChange={(e) => {
                  center();
                  setScene(e.target.value as keyof typeof scenes);
                }}
              >
                {keys(scenes).map((id) => (
                  <option key={id} value={id}>
                    {scenes[id][0]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Effektstufe
              <select
                id="quality"
                value={quality}
                onChange={(e) => setQuality(e.target.value as Tier | "auto")}
              >
                {Object.entries(tiers).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <Status />
            <div className={styles.controls}>
              {ranges.map(([key, name, min, max, unit]) => (
                <label key={key}>
                  {name}
                  <input
                    id={key}
                    aria-label={name}
                    aria-valuetext={`${values[key]}${unit}`}
                    type="range"
                    min={min}
                    max={max}
                    value={values[key]}
                    onChange={(e) =>
                      setValues({ ...values, [key]: Number(e.target.value) })
                    }
                  />
                  <span>
                    {values[key]}
                    {unit}
                  </span>
                </label>
              ))}
            </div>
            <label>
              Transparenz reduzieren
              <input
                id="opaque"
                type="checkbox"
                checked={opaque}
                onChange={(e) => setOpaque(e.target.checked)}
              />
            </label>
            <label>
              Kontrast erhöhen
              <input
                id="contrast"
                type="checkbox"
                checked={contrast}
                onChange={(e) => setContrast(e.target.checked)}
              />
            </label>
            <label>
              Bewegung reduzieren
              <input
                id="motion"
                type="checkbox"
                checked={motion}
                onChange={(e) => setMotion(e.target.checked)}
              />
            </label>
            <button
              onClick={() => {
                center();
                setScene("aerial");
                setTheme("auto");
                setQuality("auto");
                setValues(defaults);
                setOpaque(false);
                setMotion(false);
                setContrast(false);
              }}
            >
              Zurücksetzen
            </button>
          </div>
          <PanTest
            backdrop={backdrop}
            running={running}
            setRunning={setRunning}
            quality={quality}
          />
        </aside>
      </main>
    </GlassProvider>
  );
}
