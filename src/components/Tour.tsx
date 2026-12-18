"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Viewer } from "@photo-sphere-viewer/core";
import { MarkersPlugin } from "@photo-sphere-viewer/markers-plugin";
import { GyroscopePlugin } from "@photo-sphere-viewer/gyroscope-plugin";
import "@photo-sphere-viewer/core/index.css";
import "@photo-sphere-viewer/markers-plugin/index.css";
import type { Campus } from "@/lib/model";
import { ArrowUpRight, X } from "lucide-react";

type Views = NonNullable<Campus["panoramas"]>;

function projectViews(views: Views, places: Campus["places"]) {
  const codes = new Map(places.map((p) => [p.id, p.code]));
  const xs = views.map((v) => v.position[0]),
    ys = views.map((v) => v.position[1]);
  const left = Math.min(...xs),
    right = Math.max(...xs);
  const bottom = Math.min(...ys),
    top = Math.max(...ys);
  const scale =
    60 / Math.max(1, (right - left) * 69000, (top - bottom) * 111200);
  return new Map(
    views.map((v) => [
      v.id,
      {
        name: codes.get(v.place) ?? v.place,
        x: 60 + (v.position[0] - (left + right) / 2) * 69000 * scale,
        y: 60 - (v.position[1] - (top + bottom) / 2) * 111200 * scale,
      },
    ]),
  );
}

export default function Tour({
  views,
  places,
  initial,
  en,
  close,
}: {
  views: Views;
  places: Campus["places"];
  initial: string;
  en: boolean;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    container = useRef<HTMLDivElement>(null),
    cone = useRef<SVGGElement>(null);
  const [id, change] = useState(initial),
    [failed, fail] = useState<string>();
  const active = views.find((v) => v.id === id)!;
  const points = useMemo(() => projectViews(views, places), [views, places]);
  const current = points.get(id)!;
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
          navbar: ["zoomOut", "zoomIn", "gyroscope", "fullscreen"],
          ...(!en && {
            lang: {
              zoomOut: "Verkleinern",
              zoomIn: "Vergrößern",
              fullscreen: "Vollbild",
              gyroscope: "Bewegungssteuerung",
              loading: "Wird geladen …",
              loadError: "Das Panorama kann nicht geladen werden.",
              menu: "Menü",
              close: "Schließen",
              webglError: "WebGL ist nicht verfügbar.",
            },
          }),
        });
        const markers = viewer.getPlugin<MarkersPlugin>(MarkersPlugin);
        viewer.addEventListener("ready", () => {
          fail(undefined);
          for (const link of active.links)
            markers.addMarker({
              id: link.to,
              html: '<span class="jump">↑</span>',
              position: { yaw: `${link.yaw}deg`, pitch: `${link.pitch}deg` },
            });
        });
        markers.addEventListener("select-marker", (e) => change(e.marker.id));
        viewer.addEventListener("position-updated", (e) => {
          cone.current?.setAttribute(
            "transform",
            `translate(${current.x} ${current.y}) rotate(${(e.position.yaw * 180) / Math.PI})`,
          );
        });
        viewer.addEventListener("panorama-error", () => fail(active.id));
      } catch {
        queueMicrotask(() => fail(active.id));
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      viewer?.destroy();
    };
  }, [active, current, en]);
  return (
    <dialog className="tour" ref={dialog} onCancel={close} aria-label="360°">
      <div ref={container} className="absolute inset-0" />
      <div className="tour-head row glass">
        <strong>360° · {current.name}</strong>
        <button
          className="icon"
          aria-label={en ? "Close" : "Schließen"}
          onClick={close}
        >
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
        {failed === id && (
          <p role="alert">
            {en ? "Panorama unavailable" : "Rundumblick nicht verfügbar"}
          </p>
        )}
      </div>
      <div className="mini glass">
        <svg
          viewBox="0 0 120 120"
          width="92"
          role="img"
          aria-label={
            en ? "Position and direction" : "Position und Blickrichtung"
          }
        >
          {active.links.map((link) => {
            const target = points.get(link.to)!;
            return (
              <line
                key={link.to}
                x1={current.x}
                y1={current.y}
                x2={target.x}
                y2={target.y}
                stroke="var(--muted)"
                strokeDasharray="3 4"
              />
            );
          })}
          {[...points].map(([key, v]) => (
            <circle key={key} cx={v.x} cy={v.y} r="5" fill="var(--muted)">
              <title>{v.name}</title>
            </circle>
          ))}
          <g
            ref={cone}
            transform={`translate(${current.x} ${current.y}) rotate(${active.heading})`}
            fill="var(--accent)"
          >
            <path d="M0 0 L-14 -26 L14 -26Z" opacity=".5" />
            <circle r="7" />
          </g>
        </svg>
        <div>
          <strong>{current.name}</strong>
          {active.links.map((l) => {
            const target = views.find((v) => v.id === l.to)!;
            return (
              <button key={l.to} onClick={() => change(l.to)}>
                {/* Use the published preview directly, including in the offline demo. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt=""
                  width="56"
                  height="36"
                  src={
                    target.media === "demo"
                      ? "/demo.webp"
                      : `/api/media/${target.media}?preview`
                  }
                  onError={(e) => {
                    e.currentTarget.hidden = true;
                  }}
                />
                <ArrowUpRight size={18} />
                {points.get(l.to)!.name}
              </button>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}
