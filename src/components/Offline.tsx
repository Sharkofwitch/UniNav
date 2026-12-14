"use client";
import { useEffect, useState } from "react";
export function Offline({ en }: { en: boolean }) {
  const [status, set] = useState("pending");
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    )
      return;
    let active = true;
    const update = () => {
      if (active) set(navigator.onLine ? "ready" : "offline");
    };
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then(() => {
        if (!active) return;
        update();
        window.addEventListener("online", update);
        window.addEventListener("offline", update);
      })
      .catch(() => {
        if (active) set("failed");
      });
    return () => {
      active = false;
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  if (status === "pending") return null;
  return (
    <small role="status">
      {status === "ready"
        ? en
          ? "Available offline"
          : "Offline verfügbar"
        : status === "offline"
          ? en
            ? "Offline · stored version"
            : "Offline · gespeicherter Stand"
          : en
            ? "Offline storage unavailable"
            : "Offline-Speicherung nicht verfügbar"}
    </small>
  );
}
