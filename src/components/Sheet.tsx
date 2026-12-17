"use client";
import { useEffect, useRef, useState } from "react";

type Drag = {
  id: number;
  start: number;
  height: number;
  y: number;
  time: number;
  velocity: number;
  moved: boolean;
  stops: number[];
};

function stops(el: HTMLElement) {
  const h = el.parentElement!.clientHeight;
  const peek = 112 + parseFloat(getComputedStyle(el).paddingBottom);
  return [peek, Math.max(peek + 44, h * 0.48), h * 0.9];
}

export function Sheet({
  children,
  label = "Ansicht vergrößern oder verkleinern",
  size: controlled,
  onSize,
}: {
  children: React.ReactNode;
  label?: string;
  size?: number;
  onSize?: (size: number) => void;
}) {
  const [local, setLocal] = useState(1);
  const size = controlled ?? local;
  const setSize = onSize ?? setLocal;
  const sheet = useRef<HTMLElement>(null);
  const drag = useRef<Drag | null>(null);
  const frame = useRef(0);
  const suppressClick = useRef(false);

  useEffect(() => {
    const el = sheet.current!;
    const reset = () => {
      cancelAnimationFrame(frame.current);
      if (drag.current) suppressClick.current = true;
      drag.current = null;
      el.style.removeProperty("--drag-height");
    };
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const stage = el.parentElement!;
    let height = stage.clientHeight;
    const observer = new ResizeObserver(() => {
      if (stage.clientHeight === height) return;
      height = stage.clientHeight;
      reset();
    });
    observer.observe(stage);
    const mobile = matchMedia("(max-width: 700px)");
    const switchLayout = () => {
      const scroller = el.querySelector(".scroll");
      if (!scroller) return;
      const focus = document.activeElement;
      scroller.scrollTop = 0;
      if (focus && scroller.contains(focus)) {
        focus.scrollIntoView({ block: "nearest" });
      }
    };
    mobile.addEventListener("change", switchLayout);
    motion.addEventListener("change", reset);
    window.addEventListener("resize", reset);
    return () => {
      reset();
      observer.disconnect();
      mobile.removeEventListener("change", switchLayout);
      motion.removeEventListener("change", reset);
      window.removeEventListener("resize", reset);
    };
  }, []);

  function snap(next: number, velocity = 0) {
    const el = sheet.current!;
    cancelAnimationFrame(frame.current);
    const index = Math.max(0, Math.min(2, next));
    const target = stops(el)[index];
    let height = el.getBoundingClientRect().height;
    setSize(index);
    if (index === 0) el.querySelector(".scroll")?.scrollTo(0, 0);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.removeProperty("--drag-height");
      return;
    }
    el.style.setProperty("--drag-height", `${height}px`);
    let last = performance.now();
    const step = (now: number) => {
      if (el.dataset.size !== String(index)) {
        el.style.removeProperty("--drag-height");
        return;
      }
      // Small substeps keep the spring stable when a frame is missed.
      let dt = Math.min(0.064, (now - last) / 1000);
      last = now;
      while (dt > 0) {
        const tick = Math.min(dt, 1 / 120);
        velocity += ((target - height) * 300 - velocity * 30) * tick;
        height += velocity * tick;
        dt -= tick;
      }
      if (Math.abs(height - target) < 0.5 && Math.abs(velocity) < 5) {
        el.style.removeProperty("--drag-height");
        return;
      }
      el.style.setProperty("--drag-height", `${height}px`);
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }

  return (
    <section ref={sheet} className="sheet glass" data-size={size}>
      <button
        className="handle"
        aria-label={`${label} · ${size + 1}/3`}
        onKeyDown={(e) => {
          const next = new Map([
            ["ArrowUp", size + 1],
            ["ArrowDown", size - 1],
            ["PageUp", size + 1],
            ["PageDown", size - 1],
            ["Home", 0],
            ["End", 2],
          ]).get(e.key);
          if (next === undefined) return;
          e.preventDefault();
          snap(next);
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0 || drag.current) return;
          const el = sheet.current!;
          cancelAnimationFrame(frame.current);
          suppressClick.current = false;
          drag.current = {
            id: e.pointerId,
            start: e.clientY,
            y: e.clientY,
            time: e.timeStamp,
            velocity: 0,
            moved: false,
            height: el.getBoundingClientRect().height,
            stops: stops(el),
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          const delta = d.start - e.clientY;
          if (!d.moved && Math.abs(delta) < 4) return;
          d.moved = true;
          const dt = Math.max(1, e.timeStamp - d.time);
          d.velocity =
            0.35 * d.velocity + (0.65 * (d.y - e.clientY) * 1000) / dt;
          d.y = e.clientY;
          d.time = e.timeStamp;
          const raw = d.height + delta;
          const bounded = Math.min(d.stops[2], Math.max(d.stops[0], raw));
          const height = bounded + 24 * Math.tanh((raw - bounded) / 100);
          sheet.current!.style.setProperty("--drag-height", `${height}px`);
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          drag.current = null;
          if (!d.moved) return;
          suppressClick.current = true;
          const v =
            e.timeStamp - d.time > 90
              ? 0
              : Math.max(-2400, Math.min(2400, d.velocity));
          const projected = d.height + d.start - e.clientY + v * 0.16;
          const nearest = d.stops.reduce(
            (best, h, i) =>
              Math.abs(h - projected) < Math.abs(d.stops[best] - projected)
                ? i
                : best,
            0,
          );
          snap(nearest, v);
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.id !== e.pointerId) return;
          suppressClick.current = true;
          drag.current = null;
          snap(size);
        }}
        onClick={(e) => {
          if (!e.detail || !suppressClick.current) snap((size + 1) % 3);
        }}
      >
        <span />
      </button>
      <div
        className="scroll"
        onFocusCapture={(e) => {
          if (!matchMedia("(max-width: 700px)").matches) return;
          if (e.target.id === "search") {
            e.currentTarget.scrollTop = 0;
            snap(2);
          } else if (size === 0 && e.target.matches(":focus-visible")) snap(1);
        }}
      >
        {children}
      </div>
    </section>
  );
}
