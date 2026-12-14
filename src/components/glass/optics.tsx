"use client";

import {
  useEffect,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

export type Tier = "high" | "balanced" | "simple";

const isBrowser =
  typeof window !== "undefined" && typeof document !== "undefined";

function chromium() {
  if (!isBrowser) return false;
  const ua = navigator.userAgent || "";
  const branded = (navigator as { chrome?: unknown }).chrome;
  return /(?:Chrome|Edg|OPR)\/\d+/.test(ua) || Boolean(branded);
}

function backdrop() {
  if (!isBrowser) return false;
  return typeof CSS !== "undefined" && CSS.supports("backdrop-filter:blur(1px)");
}

function systemPreferences() {
  if (!isBrowser) return { blocked: true, motion: false };
  return {
    blocked:
      matchMedia("(prefers-reduced-transparency:reduce)").matches ||
      matchMedia("(prefers-contrast:more)").matches ||
      matchMedia("(forced-colors:active)").matches,
    motion: !matchMedia("(prefers-reduced-motion:reduce)").matches,
  };
}

function lowEndDevice() {
  if (!isBrowser) return true;
  const memory = (navigator as { deviceMemory?: number }).deviceMemory;
  const cores = navigator.hardwareConcurrency;
  const saveData = matchMedia("(save-data:on)").matches;
  return (
    saveData ||
    (memory !== undefined && memory < 2) ||
    (cores !== undefined && cores <= 2) ||
    window.screen.width < 768
  );
}

function subscribeNever() {
  return () => {};
}

/** Measures sustained frames for about a second before choosing a tier. */
function probeFrames() {
  return new Promise<Tier>((resolve) => {
    if (!isBrowser) {
      resolve("simple");
      return;
    }
    if (lowEndDevice()) {
      resolve("balanced");
      return;
    }
    if (!backdrop()) {
      resolve("simple");
      return;
    }
    let frames = 0;
    let done = false;
    const finish = (tier: Tier) => {
      if (done) return;
      done = true;
      clearTimeout(timeout);
      resolve(tier);
    };
    const timeout = setTimeout(() => finish("balanced"), 1600);
    const tick = () => {
      if (done) return;
      frames++;
      if (frames >= 50) {
        finish(chromium() ? "high" : "balanced");
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

export function useGlassTier(
  request: Tier | "auto",
  opaque: boolean,
  reduceMotion: boolean,
) {
  const [system] = useState(systemPreferences);
  const hydrated = useSyncExternalStore(subscribeNever, () => true, () => false);
  const [probe, setProbe] = useState<Tier | null>(null);

  useEffect(() => {
    if (!hydrated || request !== "auto" || probe) return;
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      void probeFrames().then((result) => {
        if (!cancelled) setProbe(result);
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [hydrated, probe, request]);

  const tier: Tier =
    system.blocked || opaque
      ? "simple"
      : request === "auto"
        ? (probe ?? "simple")
        : request;
  return {
    tier,
    motion: tier === "high" && !reduceMotion && system.motion,
    fps: tier === "high" ? 60 : tier === "balanced" ? 30 : null,
    lens: hydrated && tier === "high" && chromium() && backdrop(),
  };
}

/**
 * Builds a radial displacement map: neutral in the middle, pushed outward
 * near the rim, so the material reads as a lens rather than a blur.
 */
function displacement(size: number, strength: number, radius: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return "";
  const pixels = context.createImageData(size, size);
  const center = size / 2;
  const reach = Math.hypot(center, center);
  // Larger corner radii push the refracted band further towards the rim.
  const inner = 0.34 + Math.min(0.2, radius / 160);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - center;
      const dy = y - center;
      const edge =
        Math.max(0, Math.hypot(dx, dy) / reach - inner) / (1 - inner);
      const turn = Math.atan2(dy, dx);
      const at = (y * size + x) * 4;
      pixels.data[at] = Math.round(
        128 + Math.cos(turn) * edge * strength * 4,
      );
      pixels.data[at + 1] = Math.round(
        128 + Math.sin(turn) * edge * strength * 4,
      );
      pixels.data[at + 2] = 128;
      pixels.data[at + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  try {
    return canvas.toDataURL("image/png");
  } catch {
    return "";
  }
}

export function useLens(
  enabled: boolean,
  radius: number,
  strength: number,
) {
  const raw = useId();
  const id = `gl-${raw.replace(/[^A-Za-z0-9_-]/g, "")}`;
  const hydrated = useSyncExternalStore(subscribeNever, () => true, () => false);
  const map = useMemo(() => {
    if (!hydrated || !enabled) return "";
    return displacement(192, Math.min(32, Math.max(0, strength)), radius);
  }, [enabled, hydrated, radius, strength]);
  const filter = enabled && map ? `url(#${id})` : "";
  const svg =
    enabled && map ? (
      <svg
        aria-hidden="true"
        focusable="false"
        style={{ position: "absolute", width: 0, height: 0 }}
      >
        <defs>
          <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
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
    ) : null;
  return { filter, svg };
}
