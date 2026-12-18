"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useGlassStatus } from "@/components/glass";
import styles from "./lab.module.css";

function summarize(times: number[]) {
  const intervals = times.slice(1).map((t, i) => +(t - times[i]).toFixed(3));
  const ordered = [...intervals].sort((a, b) => a - b);
  return {
    fps: (intervals.length * 1000) / (times[times.length - 1] - times[0]),
    p95: ordered[Math.ceil(ordered.length * 0.95) - 1],
    max: ordered[ordered.length - 1],
    intervals,
  };
}

export function PanTest({
  backdrop,
  running,
  setRunning,
  quality,
}: {
  backdrop: RefObject<HTMLDivElement | null>;
  running: boolean;
  setRunning: (value: boolean) => void;
  quality: string;
}) {
  const { tier, motion } = useGlassStatus();
  const [message, setMessage] = useState("");
  const [download, setDownload] = useState("");
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const map = backdrop.current;
    const preview = map?.parentElement;
    if (!running || !map || !preview) return;
    const width = innerWidth,
      height = innerHeight;
    const frames: number[] = [];
    let active = true;
    let frame = 0;
    let start: number | undefined;
    const original = map.style.transform;
    function stop(reason: string) {
      active = false;
      setMessage(reason);
      setRunning(false);
    }
    const interrupt = () => stop("Messung unterbrochen.");
    const pan = (t: number) => {
      if (!active) return;
      start ??= t;
      const elapsed = t - start;
      map.style.transform = `translate3d(${64 * Math.sin(elapsed / 500)}px,${40 * Math.cos(elapsed / 300)}px,0)`;
      if (elapsed >= 500) frames.push(t);
      if (!frames.length || t - frames[0] < 5000) {
        frame = requestAnimationFrame(pan);
        return;
      }
      const result = summarize(frames);
      const trace = {
        width,
        height,
        dpr: devicePixelRatio,
        tier,
        scene: "light",
        ...result,
      };
      setDownload(
        `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(trace))}`,
      );
      stop(
        `${result.fps.toFixed(2).replace(".", ",")} fps · längstes Bild: ${result.max} ms`,
      );
    };
    preview.scrollIntoView({ block: "start", behavior: "instant" });
    const top = scrollY;
    const onScroll = () => {
      if (scrollY !== top) interrupt();
    };
    button.current?.focus({ preventScroll: true });
    const image = new Image();
    image.src = "/overview-light.svg";
    image
      .decode()
      .then(() => {
        if (!active) return;
        const rect = preview.getBoundingClientRect();
        const surfaces = [...preview.querySelectorAll("[data-glass]")];
        const filters = surfaces.filter(
          (el) => getComputedStyle(el).backdropFilter !== "none",
        );
        if (!motion) {
          stop("Schwenktest pausiert: Bewegung ist reduziert.");
          return;
        }
        if (
          document.hidden ||
          quality !== tier ||
          rect.top < -1 ||
          rect.bottom > innerHeight + 1 ||
          filters.length !== 3 ||
          (tier === "high" && preview.querySelectorAll("feImage").length !== 3)
        ) {
          stop("Vorschau vollständig anzeigen und Effekte prüfen.");
          return;
        }
        frame = requestAnimationFrame(pan);
      })
      .catch(() => {
        if (active) stop("Karte konnte nicht geladen werden.");
      });
    window.addEventListener("resize", interrupt);
    window.addEventListener("scroll", onScroll);
    document.addEventListener("visibilitychange", interrupt);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      map.style.transform = original;
      window.removeEventListener("resize", interrupt);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", interrupt);
    };
  }, [backdrop, running, setRunning, tier, quality, motion]);

  useEffect(() => {
    if (message && !running)
      button.current?.parentElement?.scrollIntoView({
        block: "nearest",
        behavior: "instant",
      });
  }, [message, running]);

  return (
    <div className={styles.test}>
      <button
        ref={button}
        type="button"
        onClick={() => {
          setDownload("");
          if (!running && tier !== "simple" && !motion) {
            setMessage("Kein Schwenktest bei reduzierter Bewegung.");
            return;
          }
          if (!running && (quality !== tier || tier === "simple")) {
            setMessage(
              "Bitte Ausgewogen oder Hoch direkt wählen. Transparenz und Bewegung müssen aktiv sein.",
            );
            return;
          }
          setMessage(running ? "Messung abgebrochen." : "");
          setRunning(!running);
        }}
      >
        {running ? "Abbrechen" : "Schwenktest"}
      </button>
      <output>{message}</output>
      {download && (
        <a href={download} download="glas-messung.json">
          Messdaten speichern
        </a>
      )}
    </div>
  );
}
