import { MapPinOff } from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
export default async function NotFound() {
  const en = (await headers()).get("accept-language")?.startsWith("en");
  return (
    <main className="problem-page" lang={en ? "en" : "de"}>
      <section className="empty-state">
        <MapPinOff size={36} />
        <h1>{en ? "Page not found" : "Seite nicht gefunden"}</h1>
        <p>
          {en
            ? "Check the link or search for a place on the map."
            : "Prüfe den Link oder suche den Ort auf der Karte."}
        </p>
        <Link href="/app">{en ? "Open campus map" : "Campuskarte öffnen"}</Link>
      </section>
    </main>
  );
}
