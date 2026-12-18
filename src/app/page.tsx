import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { MapPinned, ArrowUpRight } from "lucide-react";
import styles from "./product.module.css";

type Props = { searchParams: Promise<{ demo?: string; lang?: string }> };
async function english(params: Props["searchParams"]) {
  const { lang } = await params;
  return lang
    ? lang === "en"
    : ((await headers()).get("accept-language")?.startsWith("en") ?? false);
}
export async function generateMetadata({ searchParams }: Props) {
  const en = await english(searchParams);
  return {
    title: en
      ? "UniNav · Find your way around Paderborn University"
      : "UniNav · Dein Weg über den Campus Paderborn",
    description: en
      ? "Explore campus buildings, compare walking routes and try indoor navigation in a fictional demo."
      : "Gebäude suchen, Fußwege vergleichen und Indoor-Navigation in einer fiktiven Demo ausprobieren.",
  };
}
export default async function Product({ searchParams }: Props) {
  if ((await searchParams).demo !== undefined) redirect("/app?demo");
  const en = await english(searchParams),
    lang = en ? "en" : "de";
  const t = (de: string, eng: string) => (en ? eng : de);
  const open = t("Karte öffnen", "Open map");
  const scenes = [
    [
      "map",
      t("Paderborn · Campuskarte", "Paderborn · Campus map"),
      t("Wo ist mein Hörsaal?", "Where’s my lecture hall?"),
      t(
        "Suche nach dem Audimax oder einem Gebäudekürzel. Im Luftbild erkennst du, welche Wege zwischen den Gebäuden liegen.",
        "Search for the Audimax or a building code. Switch to aerial imagery to see the paths between buildings.",
      ),
      "/app",
      open,
    ],
    [
      "route",
      t("01 · Wege vergleichen", "01 · Compare routes"),
      t("Treppe oder Aufzug?", "Stairs or lift?"),
      t(
        "In der Simulation gibt es zwei Wege zur selben Tür. Vergleiche die Gehzeiten, meide einzelne Abschnitte und folge den Etagenwechseln Schritt für Schritt.",
        "Two simulated paths lead to the same door. Compare travel times, skip individual segments and follow floor changes step by step.",
      ),
      "/route?demo&from=bus&to=O2.267&profile=relaxed",
      t("Route ausprobieren", "Try the route"),
    ],
    [
      "room",
      t("02 · Indoor-Demo", "02 · Indoor demo"),
      t("Schon mal umsehen.", "Take a look inside."),
      t(
        "Öffne den fiktiven Raum O2.267 und drehe dich im Beispielpanorama um. Die Demo zeigt, wie die Orientierung im Gebäude funktionieren kann.",
        "Open fictional room O2.267 and explore a sample panorama. The demo shows how indoor directions can work.",
      ),
      "/r/O2.267?demo",
      t("Demo starten", "Start demo"),
    ],
  ];
  return (
    <main className={styles.product} lang={lang}>
      <nav aria-label={t("Hauptnavigation", "Main navigation")}>
        <strong>
          <MapPinned size={27} /> UniNav
        </strong>
        <a href={`/?lang=${en ? "de" : "en"}`} lang={en ? "de" : "en"}>
          {en ? "Deutsch" : "English"}
        </a>
        <Link prefetch={false} href="/app">
          {open}
        </Link>
      </nav>
      {scenes.map(([id, label, title, description, href, action], i) => (
        <section key={id} className={styles.scene}>
          <div>
            <strong>{label}</strong>
            {!i ? <h1>{title}</h1> : <h2>{title}</h2>}
            <p>{description}</p>
            <Link prefetch={false} href={href}>
              {action}
              <ArrowUpRight aria-hidden="true" />
            </Link>
            {!i && (
              <small>
                {t(
                  "Unabhängiges Projekt · Außenwege ungeprüft",
                  "Independent project · Outdoor paths unverified",
                )}
              </small>
            )}
          </div>
          <figure>
            {/* Actual app captures, pre-sized and compressed at capture time. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/product/${id}-${lang}.webp`}
              alt={`${label} · UniNav`}
              width={i ? 660 : 450}
              height={i ? 1428 : 974}
              loading={i ? "lazy" : "eager"}
              fetchPriority={i ? "auto" : "high"}
            />
          </figure>
        </section>
      ))}
      <section className={styles.end}>
        <h2>{t("Und ohne Netz?", "No signal?")}</h2>
        <p>
          {t(
            "Öffne die Karte vorher online und warte auf „Offline verfügbar“. Dann bleiben Campuskarte, Suche und Routen auf diesem Gerät nutzbar.",
            "Open the map online and wait for “Available offline”. The campus map, search and routes will stay available on this device.",
          )}
        </p>
        <Link prefetch={false} href="/app">
          {open}
          <ArrowUpRight aria-hidden="true" />
        </Link>
      </section>
      <footer>
        <span>
          UniNav ·{" "}
          {t("Keine offizielle Wegauskunft", "Not official directions")}
        </span>
        <Link prefetch={false} href="/info">
          {t("Quellen & Datenschutz", "Sources & privacy")}
        </Link>
        <a href="https://github.com/Sharkofwitch/UniNav">GitHub</a>
        <a href="https://www.openstreetmap.org/copyright">
          © OpenStreetMap · ODbL
        </a>
        <span>Geobasis NRW · dl-zero-de/2.0</span>
      </footer>
    </main>
  );
}
