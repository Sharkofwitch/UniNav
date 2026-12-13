# 003 · Sicherheitsgrenze
Lokale Argon2id-Konten mit widerrufbaren, zufälligen, nur gehasht gespeicherten Sitzungstokens statt langlebiger Rollen-Claims. Jede Mutation prüft Origin, Version und den serverseitig bestimmten Umfang. Kein Default-Passwort. Aufwand: Ablauf, Ratenlimit und CSRF selbst testen. Für Hochschul-SSO Auth.js/OIDC vor dieselbe Rechteprüfung setzen.
