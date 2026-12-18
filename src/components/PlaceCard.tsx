"use client";

import dynamic from "next/dynamic";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  Binoculars,
  Bookmark,
  Clock3,
  Layers,
  LocateFixed,
  Navigation,
  Users,
  ListChecks,
  Accessibility,
  X,
} from "lucide-react";
import type { Campus, Place } from "@/lib/model";
import { Boundary } from "./Boundary";
import { Share } from "./Share";
import styles from "./place.module.css";

const Tour = dynamic(() => import("./Tour"), { ssr: false });

type Props = {
  origin?: { id: string; left: number; top: number; time: number };
  data: Campus;
  place: Place;
  floor?: string;
  title: string;
  subtitle: string;
  en: boolean;
  saved: boolean;
  save: () => void;
  close: () => void;
  route: () => void;
  center: () => void;
  changeFloor: (id: string) => void;
  children?: ReactNode;
};

export default function PlaceCard({
  origin,
  data,
  place,
  floor,
  title,
  subtitle,
  en,
  saved,
  save,
  close,
  route,
  center,
  changeFloor,
  children,
}: Props) {
  const t = (de: string, english: string) => (en ? english : de);
  const demo = data.provenance === "demo";
  const building = place.kind === "building" ? place.id : place.building;
  const levels = data.levels.filter((l) => l.building === building);
  const pano = data.panoramas?.find((p) => p.place === place.id);
  const [tour, show] = useState(false);
  const [failed, fail] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const el = heading.current;
    if (
      !el ||
      !el.animate ||
      origin?.id !== place.id ||
      performance.now() - origin.time > 600
    )
      return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const target = el.getBoundingClientRect();
    const x = origin.left - target.left,
      y = origin.top - target.top;
    const animation = el.animate(
      [
        {
          transform: `translate(${x}px,${y}px) scale(.8)`,
          transformOrigin: "top left",
        },
        { transform: "translate(0,0) scale(1)", transformOrigin: "top left" },
      ],
      { duration: 240, easing: "cubic-bezier(.2,.8,.2,1)" },
    );
    const cancel = () => animation.cancel();
    media.addEventListener("change", cancel);
    return () => {
      media.removeEventListener("change", cancel);
      cancel();
    };
  }, [origin, place.id]);
  const link =
    place.kind === "room"
      ? `r/${encodeURIComponent(place.code)}`
      : `${place.kind === "building" ? "b" : "p"}/${encodeURIComponent(place.id)}`;
  const look = t("Umsehen", "Look around");
  function openTour(button: HTMLButtonElement) {
    trigger.current = button;
    show(true);
  }
  return (
    <section className={styles.card} aria-labelledby="place-title">
      <header>
        <div>
          <h2 ref={heading} id="place-title">
            {title}
          </h2>
          <p>
            {subtitle}
            {place.building &&
              ` · ${t("Gebäude", "Building")} ${data.places.find((p) => p.id === place.building)?.code ?? place.building}`}
          </p>
        </div>
        <button
          className="icon"
          aria-label={t("Schließen", "Close")}
          onClick={close}
        >
          <X size={20} />
        </button>
      </header>
      {pano && !failed && (
        <button
          className={styles.hero}
          aria-haspopup="dialog"
          onClick={(e) => openTour(e.currentTarget)}
        >
          {/* The same-origin preview uses exactly the viewer's published media. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt=""
            src={
              pano.media === "demo" ? "/demo.webp" : `/api/media/${pano.media}`
            }
            onError={() => fail(true)}
          />
          <span>
            <Binoculars size={18} />
            360° · {look}
            {pano.media === "demo" && t(" · Beispielfoto", " · Sample photo")}
          </span>
        </button>
      )}
      <div className={styles.actions}>
        {place.node && (
          <button className={styles.route} onClick={route}>
            <Navigation />
            Route
          </button>
        )}
        {pano && (
          <button
            onClick={(e) => openTour(e.currentTarget)}
            aria-haspopup="dialog"
          >
            <Binoculars />
            {look}
          </button>
        )}
        <Share
          en={en}
          demo={demo}
          label={title}
          url={`${location.origin}/${link}${demo ? "?demo" : ""}`}
        />
        <button aria-pressed={saved} onClick={save}>
          <Bookmark fill={saved ? "currentColor" : "none"} />
          {saved ? t("Gemerkt", "Saved") : t("Merken", "Save")}
        </button>
      </div>
      {!place.node && (
        <p>
          {t(
            "Keine Route: Ein verbundener Eingang fehlt.",
            "No route: no connected entrance.",
          )}
        </p>
      )}
      <div className={styles.info}>
        <button onClick={center}>
          <LocateFixed size={20} />
          {t("Auf Karte zeigen", "Show on map")}
        </button>
        {levels.length > 0 && (
          <label>
            <Layers size={20} />
            {t("Etage wechseln", "Change floor")}
            <select
              value={floor ?? ""}
              onChange={(e) => changeFloor(e.target.value)}
            >
              {!floor && (
                <option value="" disabled>
                  {t("Wählen", "Choose")}
                </option>
              )}
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.ordinal || t("EG", "G")}
                </option>
              ))}
            </select>
          </label>
        )}
        {place.hours && (
          <p>
            <Clock3 size={20} />
            {place.hours}
          </p>
        )}
        {place.capacity != null && (
          <p>
            <Users size={20} />
            {place.capacity} {t("Plätze", "seats")}
          </p>
        )}
        {!!place.equipment?.length && (
          <p>
            <ListChecks size={20} />
            {place.equipment
              .map((item) => (en && item === "WLAN" ? "Wi-Fi" : item))
              .join(", ")}
          </p>
        )}
        <p>
          <Accessibility size={20} />
          {demo
            ? t("Zugänge nur simuliert", "Simulated access only")
            : t("Barrierefreiheit nicht geprüft", "Accessibility not verified")}
        </p>
      </div>
      {children}
      {!demo && (
        <small>
          {place.provenance.toUpperCase()} ·{" "}
          {place.verified
            ? t("Geprüft", "Verified")
            : t("Ungeprüft", "Unverified")}
        </small>
      )}
      {!pano && (
        <small>
          {t(
            "Für diesen Ort gibt es noch keinen Rundumblick.",
            "There is no panorama for this place yet.",
          )}
        </small>
      )}
      {failed && (
        <small role="status">
          {t("Vorschau nicht verfügbar.", "Preview unavailable.")}
        </small>
      )}
      {tour && pano && (
        <Boundary
          label={t("Rundumblick nicht verfügbar", "Panorama unavailable")}
        >
          <Tour
            views={data.panoramas!}
            places={data.places}
            initial={pano.id}
            en={en}
            close={() => {
              show(false);
              requestAnimationFrame(() => trigger.current?.focus());
            }}
          />
        </Boundary>
      )}
    </section>
  );
}
