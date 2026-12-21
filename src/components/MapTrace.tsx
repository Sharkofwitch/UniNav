import { useEffect, useRef, useState } from "react";

// Explicit opt-in only. Do not retain coordinates, labels, URLs or user agents.
export default function MapTrace({ en }: { en: boolean }) {
  const [recording, start] = useState(false);
  const [trace, save] = useState<{
    intervals: number[];
    moves: number;
    mode: string;
    width: number;
    height: number;
    dpr: number;
  } | null>(null);
  const [error, warn] = useState(false);
  const frame = useRef(0);
  useEffect(() => {
    if (!recording) return;
    let last = 0,
      first = 0,
      moves = 0;
    const intervals: number[] = [];
    const map =
      document.querySelector(".overview") ??
      document.querySelector(".maplibregl-canvas");
    const move = (e: PointerEvent) => {
      if (e.buttons && map?.contains(e.target as Node)) moves++;
    };
    function finish(ok: boolean) {
      cancelAnimationFrame(frame.current);
      start(false);
      warn(!ok);
      if (ok)
        save({
          intervals,
          moves,
          mode: map?.matches(".overview") ? "svg" : "webgl",
          width: innerWidth,
          height: innerHeight,
          dpr: devicePixelRatio,
        });
    }
    const cancel = () => finish(false);
    function tick(time: number) {
      if (!first) first = time;
      if (last) intervals.push(time - last);
      last = time;
      if (time - first >= 5000) finish(!!map?.isConnected && moves >= 30);
      else frame.current = requestAnimationFrame(tick);
    }
    document.addEventListener("pointermove", move, true);
    document.addEventListener("visibilitychange", cancel);
    window.addEventListener("resize", cancel);
    frame.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame.current);
      document.removeEventListener("pointermove", move, true);
      document.removeEventListener("visibilitychange", cancel);
      window.removeEventListener("resize", cancel);
    };
  }, [recording]);
  return (
    <aside className="map-trace">
      <button
        disabled={recording}
        onClick={() => {
          save(null);
          warn(false);
          start(true);
        }}
      >
        {recording
          ? en
            ? "Pan for 5 s"
            : "5 s schwenken"
          : en
            ? "Measure map"
            : "Karte messen"}
      </button>
      {error && (
        <small role="alert">
          {en
            ? "Pan continuously and keep the tab open."
            : "Durchgehend schwenken und Tab offen lassen."}
        </small>
      )}
      {trace && (
        <a
          download="uninav-map-trace.json"
          href={`data:application/json,${encodeURIComponent(JSON.stringify(trace))}`}
        >
          {(
            (trace.intervals.length * 1000) /
            trace.intervals.reduce((a, b) => a + b, 0)
          ).toFixed(2)}{" "}
          fps · JSON
        </a>
      )}
    </aside>
  );
}
