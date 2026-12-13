"use client";
import { useEffect, useRef, useState } from "react";
import { Viewer } from "@photo-sphere-viewer/core";
import { MarkersPlugin } from "@photo-sphere-viewer/markers-plugin";
import { GyroscopePlugin } from "@photo-sphere-viewer/gyroscope-plugin";
import "@photo-sphere-viewer/core/index.css";
import "@photo-sphere-viewer/markers-plugin/index.css";
import type { Campus } from "@/lib/model";
import { X } from "lucide-react";

export default function Tour({
  views,
  initial,
  en,
  close,
}: {
  views: NonNullable<Campus["panoramas"]>;
  initial: string;
  en: boolean;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    container = useRef<HTMLDivElement>(null);
  const [id, change] = useState(initial),
    [yaw, rotate] = useState(0),
    [failed, fail] = useState(false);
  const active = views.find((v) => v.id === id)!;
  const demo = active.provenance === "demo";
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  useEffect(() => {
    let viewer: Viewer | undefined;
    const frame = requestAnimationFrame(() => {
      try {
        viewer = new Viewer({
          container: container.current!,
          panorama:
            active.media === "demo"
              ? "/demo.webp"
              : `/api/media/${active.media}`,
          keyboard: "always",
          defaultYaw: `${active.heading}deg`,
          plugins: [MarkersPlugin, GyroscopePlugin],
          navbar: ["zoom", "gyroscope", "fullscreen"],
        });
        const markers = viewer.getPlugin<MarkersPlugin>(MarkersPlugin);
        viewer.addEventListener("ready", () => {
          for (const link of active.links)
            markers.addMarker({
              id: link.to,
              html: '<span class="jump">↑</span>',
              position: { yaw: `${link.yaw}deg`, pitch: `${link.pitch}deg` },
            });
        });
        markers.addEventListener("select-marker", (e) => change(e.marker.id));
        viewer.addEventListener("position-updated", (e) =>
          rotate(e.position.yaw),
        );
        viewer.addEventListener("panorama-error", () => fail(true));
      } catch {
        queueMicrotask(() => fail(true));
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      viewer?.destroy();
    };
  }, [active]);
  const xs = views.map((v) => v.position[0]),
    ys = views.map((v) => v.position[1]);
  const x = (a: number) =>
    20 +
    (80 * (a - Math.min(...xs))) / (Math.max(...xs) - Math.min(...xs) || 1);
  const y = (a: number) =>
    100 -
    (80 * (a - Math.min(...ys))) / (Math.max(...ys) - Math.min(...ys) || 1);
  return (
    <dialog className="tour" ref={dialog} onCancel={close} aria-label="360°">
      <div ref={container} className="absolute inset-0" />
      <div className="tour-head row glass">
        <strong>360° · {active.place}</strong>
        <button aria-label={en ? "Close" : "Schließen"} onClick={close}>
          <X />
        </button>
        {demo && (
          <small>
            Demo ·{" "}
            {en
              ? "Simulated positions, same warehouse photo"
              : "Simulierte Positionen, dasselbe Lagerhallenfoto"}{" "}
            ·{" "}
            <a href="https://polyhaven.com/a/empty_warehouse_01">
              Poly Haven CC0
            </a>
          </small>
        )}
        {failed && (
          <p role="alert">
            {en ? "Panorama unavailable" : "Rundumblick nicht verfügbar"}
          </p>
        )}
      </div>
      <div className="mini glass">
        <svg
          viewBox="0 0 120 120"
          width="120"
          role="img"
          aria-label={
            en ? "Position and direction" : "Position und Blickrichtung"
          }
        >
          {views.map((v) => (
            <circle
              key={v.id}
              cx={x(v.position[0])}
              cy={y(v.position[1])}
              r="5"
              fill="var(--muted)"
            />
          ))}
          <g
            transform={`translate(${x(active.position[0])} ${y(active.position[1])}) rotate(${(yaw * 180) / Math.PI})`}
            fill="var(--accent)"
          >
            <path d="M0 0 L-14 -26 L14 -26Z" opacity=".5" />
            <circle r="7" />
          </g>
        </svg>
        {active.links.map((l) => (
          <button key={l.to} onClick={() => change(l.to)}>
            → {views.find((v) => v.id === l.to)?.place}
          </button>
        ))}
      </div>
    </dialog>
  );
}
