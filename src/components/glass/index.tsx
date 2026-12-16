"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useGlassTier, useLens, type Tier } from "./optics";
import styles from "./glass.module.css";

type Material = "regular" | "clear" | "tinted" | "solid";
type Settings = {
  quality?: Tier | "auto";
  opaque?: boolean;
  reduceMotion?: boolean;
  blur?: number;
  tint?: number;
  lens?: number;
  outline?: number;
  radius?: number;
};
const Optics = createContext({
  lens: 0,
  radius: 28,
  light: false,
  motion: false,
  tier: "simple" as Tier,
  fps: null as string | null,
});
export function useGlassStatus() {
  const { tier, fps, motion } = useContext(Optics);
  return { tier, fps, motion };
}
const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

export function GlassProvider({
  children,
  quality = "auto",
  opaque = false,
  reduceMotion = false,
  blur = 16,
  tint = 52,
  lens = 14,
  outline = 80,
  radius = 28,
}: Settings & { children: ReactNode }) {
  const support = useGlassTier(quality, opaque, reduceMotion);
  const high = support.tier === "high";
  const strength = high && support.lens ? clamp(lens, 0, 32) : 0;
  const round = clamp(radius, 12, 40);
  const tokens = {
    "--g-blur": `${clamp(blur, 0, 36)}px`,
    "--g-alpha": clamp(tint, 4, 72) / 100,
    "--g-outline": clamp(outline, 0, 100) / 100,
    "--g-radius": `${round}px`,
  } as CSSProperties;
  return (
    <Optics.Provider
      value={{
        lens: strength,
        radius: round,
        light: high && support.motion,
        motion: support.motion,
        tier: support.tier,
        fps: support.fps ?? null,
      }}
    >
      <div
        className={styles.system}
        style={tokens}
        data-tier={support.tier}
        data-fps={support.fps ?? "pending"}
        data-lens={strength ? "on" : "off"}
        data-motion={support.motion ? "on" : "off"}
      >
        {children}
      </div>
    </Optics.Provider>
  );
}

export function Glass({
  children,
  variant = "regular",
  className = "",
}: {
  children: ReactNode;
  variant?: Material;
  className?: string;
}) {
  const node = useRef<HTMLDivElement>(null);
  const { lens, radius, light } = useContext(Optics);
  const { filter, svg } = useLens(
    node,
    variant !== "solid" && lens > 0,
    radius,
    lens,
  );
  useEffect(() => {
    const el = node.current;
    if (!el || !light || variant === "solid") return;
    let frame = 0;
    const move = (event: PointerEvent) => {
      if (frame || event.pointerType !== "mouse") return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = el.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        el.style.setProperty("--g-angle", `${132 + x * 45 - y * 20}deg`);
      });
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      el.style.removeProperty("--g-angle");
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", reset);
    return () => {
      reset();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", reset);
    };
  }, [light, variant]);
  return (
    <div
      ref={node}
      className={`${styles.surface} ${className}`}
      data-glass={variant}
      style={
        filter ? ({ "--g-distortion": filter } as CSSProperties) : undefined
      }
    >
      {svg}
      {children}
    </div>
  );
}
