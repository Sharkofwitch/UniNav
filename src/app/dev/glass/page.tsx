"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Sun, Moon, Monitor } from "lucide-react";
import { GlassProvider, Glass } from "@/components/glass";
import styles from "./lab.module.css";

type Scene = "light" | "dark" | "aerial" | "photo" | "gradient" | "white" | "black";
type Quality = "auto" | "high" | "balanced" | "simple";

const scenes: Record<Scene, { bg: string; attribution?: string }> = {
  light: { bg: "url(/overview-light.svg)" },
  dark: { bg: "url(/overview-dark.svg)" },
  aerial: { bg: "url(/campus-dop.jpg)", attribution: "© OSM, Geobasis NRW" },
  photo: { bg: "url(/demo.webp)", attribution: "© Demo Poly Haven CC0" },
  gradient: { bg: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" },
  white: { bg: "#ffffff" },
  black: { bg: "#0a0a0a" },
};

const materialProben = [
  { variant: "regular" as const, label: "Regular" },
  { variant: "clear" as const, label: "Clear" },
  { variant: "tinted" as const, label: "Tinted" },
  { variant: "solid" as const, label: "Solid" },
];

export default function GlasLabor() {
  // Szene / Hintergrund
  const [scene, setScene] = useState<Scene>("aerial");
  const [backdropTransform, setBackdropTransform] = useState({ x: 0, y: 0 });

  // Qualitätseinstellungen
  const [quality, setQuality] = useState<Quality>("auto");
  const [opaque, setOpaque] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Glas-Parameter mit Defaults
  const [blur, setBlur] = useState(16);
  const [tint, setTint] = useState(52);
  const [lens, setLens] = useState(14);
  const [outline, setOutline] = useState(80);
  const [radius, setRadius] = useState(28);

  // Theme: System mit manuellem Override
  const [theme, setTheme] = useState<"light" | "dark" | "auto">("auto");
  const [systemTheme, setSystemTheme] = useState<"light" | "dark">("dark");

  // Navigation durch Proben (für zukünftige Erweiterung)
  const [activeProbe, setActiveProbe] = useState(0);

  // System-Theme hören
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const updateSystemTheme = () => {
      setSystemTheme(mq.matches ? "dark" : "light");
    };
    updateSystemTheme();
    mq.addEventListener("change", updateSystemTheme);
    return () => mq.removeEventListener("change", updateSystemTheme);
  }, []);

  // Effective Theme: manuell oder System
  const effectiveTheme: "light" | "dark" = theme === "auto" ? systemTheme : theme;

  // Backdrop per Drag verschiebbar
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (e.buttons === 1) {
        setBackdropTransform((prev) => ({
          x: prev.x + e.movementX,
          y: prev.y + e.movementY,
        }));
      }
    };
    window.addEventListener("pointermove", handlePointerMove);
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, []);

  const resetDefaults = () => {
    setBlur(16);
    setTint(52);
    setLens(14);
    setOutline(80);
    setRadius(28);
    setScene("aerial");
    setQuality("auto");
    setOpaque(false);
    setReducedMotion(false);
    setTheme("auto");
  };

  const currentScene = scenes[scene];

  return (
    <GlassProvider
      quality={quality}
      opaque={opaque}
      reduceMotion={reducedMotion}
      blur={blur}
      tint={tint}
      lens={lens}
      outline={outline}
      radius={radius}
    >
      <main className={styles.stage} data-theme={effectiveTheme}>
        {/* Bühne – linke Hälfte */}
        <section className={styles.buehne}>
          {/* Hintergrundelement für Test – absolut, übergroß, transformierbar */}
          <div
            className={styles.backdrop}
            data-backdrop=""
            style={{
              backgroundImage: currentScene.bg,
              transform: `translate(${backdropTransform.x}px, ${backdropTransform.y}px)`,
            }}
          />

          {/* Vier Materialproben gleichzeitig sichtbar */}
          <div className={styles.probenRaster}>
            {materialProben.map((probe) => (
              <Glass key={probe.variant} variant={probe.variant} className={styles.probe}>
                <span className={styles.probeLabel} data-ink="">
                  {probe.label}
                </span>
              </Glass>
            ))}
          </div>

          {/* Navigation unter den Proben */}
          <nav className={styles.probenNav}>
            <button
              className={`${styles.navBtn} ${activeProbe === 0 ? styles.active : ""}`}
              onClick={() => setActiveProbe((p) => Math.max(0, p - 1))}
              aria-label="Vorherige Probe"
            >
              <ChevronLeft size={20} />
            </button>
            {materialProben.map((_, i) => (
              <button
                key={i}
                className={`${styles.navBtn} ${activeProbe === i ? styles.active : ""}`}
                onClick={() => setActiveProbe(i)}
                aria-label={`Probe ${i + 1}`}
              />
            ))}
            <button
              className={`${styles.navBtn} ${activeProbe === materialProben.length - 1 ? styles.active : ""}`}
              onClick={() => setActiveProbe((p) => Math.min(materialProben.length - 1, p + 1))}
              aria-label="Nächste Probe"
            >
              <ChevronRight size={20} />
            </button>
          </nav>
        </section>

        {/* Inspektor-Spalte – rechts, kompakt, opak */}
        <aside className={styles.inspektor}>
          <h1 className={styles.inspektorTitel}>Glas-Labor</h1>

          {/* Szene / Hintergrund */}
          <div className={styles.einstellung}>
            <label htmlFor="scene">Hintergrund</label>
            <select
              id="scene"
              value={scene}
              onChange={(e) => setScene(e.target.value as Scene)}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="aerial">Aerial (OSM)</option>
              <option value="photo">Photo</option>
              <option value="gradient">Verlauf</option>
              <option value="white">Weiß</option>
              <option value="black">Schwarz</option>
            </select>
            {currentScene.attribution && (
              <p className={styles.attribution}>{currentScene.attribution}</p>
            )}
          </div>

          {/* Qualität */}
          <div className={styles.einstellung}>
            <label htmlFor="quality">Qualität</label>
            <select
              id="quality"
              value={quality}
              onChange={(e) => setQuality(e.target.value as Quality)}
            >
              <option value="auto">Auto</option>
              <option value="high">High</option>
              <option value="balanced">Balanced</option>
              <option value="simple">Simple</option>
            </select>
          </div>

          {/* Checkboxen */}
          <div className={styles.checkboxRow}>
            <input
              type="checkbox"
              id="opaque"
              checked={opaque}
              onChange={(e) => setOpaque(e.target.checked)}
            />
            <label htmlFor="opaque">Undurchsichtig</label>
          </div>

          <div className={styles.checkboxRow}>
            <input
              type="checkbox"
              id="motion"
              checked={reducedMotion}
              onChange={(e) => setReducedMotion(e.target.checked)}
            />
            <label htmlFor="motion">Bewegung reduzieren</label>
          </div>

          {/* Theme Override */}
          <div className={styles.einstellung}>
            <label>Theme</label>
            <div style={{ display: "flex", gap: "8px" }}>
              {[
                { value: "light", icon: Sun, label: "Hell" },
                { value: "dark", icon: Moon, label: "Dunkel" },
                { value: "auto", icon: Monitor, label: "Auto" },
              ].map(({ value, icon: Icon, label }) => (
                <button
                  key={value}
                  onClick={() => setTheme(value as "light" | "dark" | "auto")}
                  style={{
                    flex: 1,
                    padding: "8px",
                    borderRadius: "6px",
                    border: theme === value ? "1px solid #60a5fa" : "1px solid rgba(255,255,255,0.12)",
                    background: theme === value ? "rgba(96,165,250,0.12)" : "transparent",
                    color: theme === value ? "#60a5fa" : "inherit",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "4px",
                    fontSize: "11px",
                  }}
                >
                  <Icon size={18} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Regler */}
          <div className={styles.einstellung}>
            <div className={styles.regler}>
              <label htmlFor="blur">Unschärfe</label>
              <input
                id="blur"
                type="range"
                min={0}
                max={36}
                value={blur}
                onChange={(e) => setBlur(Number(e.target.value))}
              />
              <span className={styles.reglerWert}>{blur}px</span>
            </div>
          </div>

          <div className={styles.einstellung}>
            <div className={styles.regler}>
              <label htmlFor="tint">Tönung</label>
              <input
                id="tint"
                type="range"
                min={4}
                max={72}
                value={tint}
                onChange={(e) => setTint(Number(e.target.value))}
              />
              <span className={styles.reglerWert}>{tint}%</span>
            </div>
          </div>

          <div className={styles.einstellung}>
            <div className={styles.regler}>
              <label htmlFor="lens">Linse</label>
              <input
                id="lens"
                type="range"
                min={0}
                max={32}
                value={lens}
                onChange={(e) => setLens(Number(e.target.value))}
              />
              <span className={styles.reglerWert}>{lens}</span>
            </div>
          </div>

          <div className={styles.einstellung}>
            <div className={styles.regler}>
              <label htmlFor="outline">Kante</label>
              <input
                id="outline"
                type="range"
                min={0}
                max={100}
                value={outline}
                onChange={(e) => setOutline(Number(e.target.value))}
              />
              <span className={styles.reglerWert}>{outline}%</span>
            </div>
          </div>

          <div className={styles.einstellung}>
            <div className={styles.regler}>
              <label htmlFor="radius">Ecke</label>
              <input
                id="radius"
                type="range"
                min={12}
                max={40}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
              />
              <span className={styles.reglerWert}>{radius}px</span>
            </div>
          </div>

          {/* Reset */}
          <button className={styles.resetBtn} onClick={resetDefaults}>
            Zurücksetzen
          </button>
        </aside>
      </main>
    </GlassProvider>
  );
}
