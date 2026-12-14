export default function Info() {
  return (
    <main className="block mx-auto max-w-2xl">
      <h1>UniNav</h1>
      <h2>Datenschutz · Privacy</h2>
      <p>
        Die Standortfreigabe ist freiwillig. Die App verarbeitet GPS-Koordinaten
        nur auf diesem Gerät. Suchen und Routen werden lokal berechnet.
        Favoriten, Verlauf, Sprache und öffentliche Offline-Daten bleiben bis
        zum Löschen der Websitedaten im Browser. Ein Anmelde-Cookie ist nur für
        die Verwaltung erforderlich (8 Stunden). Keine Tracking-Cookies. Beim
        Abruf erhält der Webserver technisch IP-Adresse und angeforderte URL
        einschließlich geteilter Orts-IDs.
      </p>
      <p lang="en">
        Location is optional and stays on this device. Search and routing run
        locally. Clear site data to remove favorites, history, language and
        offline copies. Only administrators use an eight-hour session cookie. No
        tracking cookies. The web server receives the IP address and requested
        URL including shared place IDs.
      </p>
      <h2>Quellen · Sources</h2>
      <p>
        ©{" "}
        <a href="https://www.openstreetmap.org/copyright">
          OpenStreetMap contributors
        </a>{" "}
        · ODbL 1.0 · <a href="/context.json">Kartendaten / map data</a> ·{" "}
        <a href="/api/campus">Wege / graph</a>. Außenwege ungeprüft. Indoor-Demo
        frei erfunden. Keine Live-Auskunft zu Aufzügen.
      </p>
      <p lang="en">
        Outdoor paths unverified. Fictional indoor demo. No live lift status.
      </p>
      <p>
        <a href="https://maplibre.org">MapLibre GL JS</a> · Inter (OFL) · Lucide
        (ISC) · Photo Sphere Viewer ·{" "}
        <a href="https://polyhaven.com/a/empty_warehouse_01">
          Empty Warehouse 01 · Poly Haven · CC0
        </a>
      </p>
      <a href="https://www.uni-paderborn.de/universitaet/anreise-lageplan">
        Offizieller Lageplan · Official campus map
      </a>
    </main>
  );
}
