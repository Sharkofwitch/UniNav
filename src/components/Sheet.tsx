"use client";
import { useRef, useState } from "react";
export function Sheet({
  children,
  label = "Ansicht vergrößern oder verkleinern",
}: {
  children: React.ReactNode;
  label?: string;
}) {
  const [size, set] = useState(1);
  const start = useRef(0);
  return (
    <section className="sheet glass" data-size={size}>
      <button
        className="handle"
        aria-label={label}
        onPointerDown={(e) => {
          start.current = e.clientY;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={(e) => {
          const dy = e.clientY - start.current;
          set(
            Math.abs(dy) < 20
              ? (size + 1) % 3
              : Math.max(0, Math.min(2, size - Math.sign(dy))),
          );
        }}
        onClick={(e) => {
          if (!e.detail) set((size + 1) % 3);
        }}
      >
        <span />
      </button>
      <div className="scroll">{children}</div>
    </section>
  );
}
