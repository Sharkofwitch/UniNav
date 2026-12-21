export default function Info() {
  return (
    <main className="block mx-auto max-w-2xl">
      <h1>UniNav</h1>
      <h2>Datenschutz · Privacy</h2>
      <p>
        Die Standortfreigabe ist freiwillig. Navigation und Suche laufen lokal.
        Nur bei aktivem Live-Standort werden Außenpositionen oder manuelle
        Check-ins im Browser verschlüsselt und übertragen. Jeder mit dem Link
        kann sie lesen. Pro Sender bleibt nur der letzte verschlüsselte Beitrag
        im Arbeitsspeicher des Servers, bis zur bestätigten Löschung oder
        maximal 24 Stunden. Das Schließen des Tabs löscht den Beitrag nicht. Der
        Server sieht Zeiten, Gruppenzuordnung und Datenmenge. Keine
        Hintergrundortung. Zuhause, Notizen, Sammlungen, Einstellungen,
        Favoriten, gespeicherte Wegsperren, Verlauf, Sprache und öffentliche
        Offline-Daten lassen sich über die Websitedaten im Browser löschen.
        Exportierte JSON-Dateien enthalten private Angaben im Klartext und
        müssen separat gelöscht werden. Ein Anmelde-Cookie ist nur für die
        Verwaltung erforderlich (8 Stunden). Keine Tracking-Cookies. Beim Abruf
        erhält der Webserver technisch IP-Adresse und angeforderte URL
        einschließlich geteilter Orts-IDs.
      </p>
      <p lang="en">
        Location is optional. Only explicit live sharing transmits encrypted
        outdoor fixes or manual check-ins. Anyone with the link can read them.
        The relay holds the last ciphertext per sender in memory for up to 24 h
        or until confirmed deletion. Closing a tab does not delete it. Timing,
        group membership and message sizes are visible to the relay. Search and
        routing run locally. Clear site data to remove home, notes, collections,
        preferences, favorites, saved exclusions, history, language and offline
        copies. Exported JSON files contain private information in plain text.
        Delete them separately. Only the administration area uses an eight-hour
        session cookie. No tracking cookies. The web server receives the IP
        address and requested URL including shared place IDs.
      </p>
      <p>
        Falls freigeschaltet, sendet eine freiwillige Rückmeldung nur den
        Kartendatensatz und die gewählte Kategorie. Die Anwendung speichert
        ausschließlich Gesamtzahlen. Einzelne Meldungen können anschließend
        keiner Person zugeordnet oder einzeln zurückgenommen werden.
      </p>
      <p lang="en">
        If enabled, voluntary feedback sends only the map dataset and the
        selected category. The app keeps totals only. Individual submissions
        cannot be linked to a person or withdrawn separately afterwards.
      </p>
      <h2>Quellen · Sources</h2>
      <p>
        Luftbild · Aerial imagery: Geobasis NRW · WMS NW DOP · dl-zero-de/2.0.
      </p>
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
