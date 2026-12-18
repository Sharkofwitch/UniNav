"use client";

import {
  useEffect,
  useId,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";

export type Tier = "high" | "balanced" | "simple";
const queries = [
  "(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)",
  "(prefers-reduced-motion: reduce)",
  "(pointer: fine) and (min-width: 900px)",
];
function connection() {
  return (
    navigator as Navigator & {
      connection?: EventTarget & { saveData?: boolean };
    }
  ).connection;
}
function subscribe(notify: () => void) {
  const sources = [...queries.map((q) => matchMedia(q)), connection()];
  sources.forEach((s) => s?.addEventListener("change", notify));
  return () => sources.forEach((s) => s?.removeEventListener("change", notify));
}
const Blocked = 1,
  Still = 2,
  Lens = 4,
  Desktop = 8,
  Weak = 16;
function snapshot() {
  const [blocked, still, desktop] = queries.map((q) => matchMedia(q).matches);
  const memory = (navigator as Navigator & { deviceMemory?: number })
    .deviceMemory;
  const weak =
    (memory != null && memory <= 2) || navigator.hardwareConcurrency <= 2;
  const lens =
    /(?:Chrome|Chromium)\/\d+/.test(navigator.userAgent) &&
    CSS.supports("backdrop-filter", "url(#lens) blur(1px)");
  return (
    (blocked || !CSS.supports("backdrop-filter", "blur(1px)") ? Blocked : 0) |
    (still ? Still : 0) |
    (lens ? Lens : 0) |
    (desktop ? Desktop : 0) |
    (weak || connection()?.saveData ? Weak : 0)
  );
}

export function useGlassTier(
  request: Tier | "auto",
  opaque: boolean,
  reduceMotion: boolean,
) {
  const system = useSyncExternalStore(
    subscribe,
    snapshot,
    () => Blocked | Still,
  );
  const [fps, setFps] = useState<number | null>(null);
  const blocked = opaque || !!(system & (Blocked | Weak));
  const measure =
    request === "auto" && !blocked && !(system & Weak) && fps === null;
  useEffect(() => {
    if (!measure) return;
    let start: number | undefined,
      frames = 0,
      frame = 0;
    function tick(time: number) {
      if (start === undefined) start = time;
      else frames++;
      const elapsed = time - start;
      if (elapsed >= 1100) setFps((frames * 1000) / elapsed);
      else frame = requestAnimationFrame(tick);
    }
    function restart() {
      cancelAnimationFrame(frame);
      start = undefined;
      frames = 0;
      if (!document.hidden) frame = requestAnimationFrame(tick);
    }
    restart();
    document.addEventListener("visibilitychange", restart);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", restart);
    };
  }, [measure]);
  // Sample with the balanced material already composited.
  const auto =
    system & Weak || (fps !== null && fps < 55)
      ? "simple"
      : system & Desktop && fps !== null && fps >= 59.9
        ? "high"
        : "balanced";
  const desired = request === "auto" ? auto : request;
  const tier: Tier = blocked
    ? "simple"
    : desired === "high" && !(system & Lens)
      ? "balanced"
      : desired;
  return {
    tier,
    motion: tier !== "simple" && !reduceMotion && !(system & Still),
    fps: request === "auto" && !blocked ? fps?.toFixed(2) : null,
    lens: tier === "high",
  };
}

// Signed distance to a rounded rectangle. Only its inner 16 CSS pixels bend.
function displacement(width: number, height: number, radius: number) {
  const canvas = document.createElement("canvas");
  const w = (canvas.width = Math.ceil(width / 2));
  const h = (canvas.height = Math.ceil(height / 2));
  const ctx = canvas.getContext("2d");
  if (!ctx || !w || !h) return "";
  const image = ctx.createImageData(w, h);
  const r = Math.min(radius, width / 2, height / 2);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = ((x + 0.5) * width) / w - width / 2,
        dy = ((y + 0.5) * height) / h - height / 2;
      const a = Math.abs(dx) - width / 2 + r,
        b = Math.abs(dy) - height / 2 + r;
      const len = Math.hypot(Math.max(a, 0), Math.max(b, 0));
      const distance = r - len - Math.min(0, Math.max(a, b));
      const shift = 127 * Math.max(0, 1 - Math.max(0, distance) / 16) ** 2;
      const i = (y * w + x) * 4;
      image.data[i] =
        128 +
        shift * Math.sign(dx) * (len ? Math.max(a, 0) / len : Number(a > b));
      image.data[i + 1] =
        128 +
        shift * Math.sign(dy) * (len ? Math.max(b, 0) / len : Number(a <= b));
      image.data[i + 3] = 255;
    }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

export function useLens(
  node: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  radius: number,
  strength: number,
) {
  const id = `gl-${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
  const [map, setMap] = useState("");
  useEffect(() => {
    const el = node.current;
    if (!enabled || !el) return;
    let timer: number | undefined;
    let first = true;
    const update = () =>
      setMap(displacement(el.offsetWidth, el.offsetHeight, radius));
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer);
      if (first) update();
      else timer = window.setTimeout(update, 100);
      first = false;
    });
    observer.observe(el);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [node, enabled, radius]);
  if (!enabled || !map) return { filter: "", svg: null };
  return {
    filter: `url(#${id})`,
    svg: (
      <svg
        aria-hidden="true"
        width="0"
        height="0"
        style={{ position: "absolute" }}
      >
        <defs>
          <filter
            id={id}
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feImage href={map} result="shift" preserveAspectRatio="none" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="shift"
              scale={strength}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>
    ),
  };
}
