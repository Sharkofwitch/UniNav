# 009 · Flüchtiges Relay

Ein Node-Prozess, flüchtige Gruppen, Polling alle 1,5 s. Das vermeidet Positionshistorien in Backups. Keine Verteilung auf mehrere Prozesse, Serverless-Instanzen oder Rolling Restarts. Auf Vercel deaktiviert. `UNINAV_ORIGIN` muss dem exakten Browser-Origin entsprechen. Nur verschlüsselte Einzelbeiträge; maximal 60 Gruppenstarts/min pro Prozess, 500 offene Gruppen, 24 Beitritte und 900 Abfragen pro Minute und Gruppe, höchstens ein Beitrag pro Sender und Sekunde. Zusätzlich am Reverse Proxy Request-Größe und Frequenz begrenzen. Siehe [DSFA](../14_DSFA_ENTWURF.md).
