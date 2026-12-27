# Familienplaner Plus – Richtlinien für Mitwirkende und Agents

## Produkt und Ziel
- Lovelace-Karte für Home Assistant. Basiert auf dem Familienplaner von Waechti (Schweiz), Stand 1.17.0. Das Original-Repository ist seit Dezember 2026 nicht mehr öffentlich; seither eigenständiges Projekt ohne Upstream-Abgleich. Die Herkunft bleibt in README, CHANGELOG, LICENSE und Bundle-Kopf vermerkt.
- Kernziel: **echte Kalendertermine direkt im Familien-Dashboard anlegen, bearbeiten und löschen** – mit Auswahl von Familienmitglied bzw. Zielkalender. Die Termine landen in den bestehenden HA-Kalendern (z. B. CalDAV Complete mit Mailcow/SOGo, aber auch Google, Local Calendar).
- Design und Funktionen der Original-Karte bleiben erhalten, solange nichts anderes entschieden ist. Bereits entschieden:
  - Keine Terminbilder (Unsplash, Bildsuche, eigene Terminbilder) und keine Google Fonts; die Karte lädt von sich aus nichts aus dem Internet. Nicht wieder einbauen. Personenfotos, Belohnungsbilder, Rezeptbilder und Nacht-Diashow bleiben.
  - «Ämtli» heisst «Aufgaben» (Schlüssel `aufgaben:`, der alte `aemtli:` wird weiter gelesen).
  - Blättern geht auch in die Vergangenheit. Sterne und Kinderansicht lassen sich mit `kinderansicht: false` abschalten.
  - Die englische Oberfläche übersetzt auch Benutzerdaten (Termintitel, Listeneinträge) über das Wörterbuch der Basis. So lassen.
- Abholungen werden ausschliesslich im [Family Pickup Planner](https://github.com/m4c3/ha-family-pickup-planner) gepflegt, nie in dieser Karte. Höchstens Anzeige über dessen schreibgeschützte Kalender-Entität, keine eigene Pickup-Logik.

## Lizenz
- PolyForm Noncommercial 1.0.0 (siehe `LICENSE`) gilt weiter, auch ohne erreichbares Original: Waechtis Code bleibt unter dieser Lizenz. Nur nicht-kommerzielle Nutzung, keine Weitergabe ohne Lizenzhinweis und «Required Notice».
- Das Gesamtwerk bleibt PolyForm NC. Keinen Code aus diesem Repo in MIT-Projekte (z. B. den Pickup Planner) übernehmen.
- `LICENSE` und die Required Notice nicht ändern. Generierte Dateien tragen die Required Notice im Kopf (`scripts/build.mjs`).

## Architektur
- `dist/familienplaner-card.js`: Basis = Original-Karte 1.17.0. Darf jetzt geändert werden (kein Upstream-Merge mehr). Fehlerbehebungen der Basis dürfen direkt dort passieren, mit Regressionstest; neue Funktionen weiter bevorzugt als Module in `src/`. Die Versionskonstante `VERSION` darin bleibt 1.17.0 und bezeichnet den Stand der Basis.
- `src/*.js`: Erweiterungen, werden in Dateinamen-Reihenfolge an die Basis angehängt. `00-core.js` stellt `__FP_PLUS__.patch(name, wrap)` bereit.
- `dist/familienplaner-plus.js`: generiertes Bundle (`npm run build`), wird committet und ist die von HACS geladene Datei (`hacs.json`). Element-Name bleibt `custom:familienplaner-card`, bestehende Dashboards laufen unverändert weiter. Nicht gleichzeitig mit der Original-Karte installieren.
- Erweiterungen hängen sich an die Klasse der Basis (`customElements.get("familienplaner-card")`) und überschreiben nur Methoden aus `BASE_CONTRACT` in `src/00-core.js`. Wer eine dieser Methoden in der Basis umbenennt oder entfernt, passt Vertrag und Erweiterung mit an; der Vertragstest und die Ankertests in `tests/events.test.mjs` schlagen sonst fehl.
- Kalender schreiben nur über die HA-WebSocket-API (`calendar/event/create|update|delete`). Bearbeiten nur anbieten, wenn `supported_features` der Entität es meldet (1 = anlegen, 2 = löschen, 4 = ändern). Nichts annehmen, was eine bestimmte Integration angeblich kann.
- Keine Laufzeit-Abhängigkeiten, Vanilla JS. Unit-Tests mit `node:test` ohne Pakete (`npm test`); Browsertests mit Playwright als einziger Entwicklungs-Abhängigkeit (`npm run e2e`, Testseite `tests/harness/` mit simuliertem hass, Bildschirmfotos als CI-Artefakt). Die CI nutzt das Playwright-Container-Image; beim Update von Playwright Version in `package.json` und Image-Tag in `ci.yml` gemeinsam ändern.
- Neue Oberflächentexte: Deutsch und Englisch. Texte in der Basis bekommen ihren englischen Eintrag im Wörterbuch der Basis; Erweiterungen in `src/` bringen ihre eigenen Texte in beiden Sprachen mit (das Wörterbuch der Basis ist von aussen nicht erreichbar).
- Neue Optionen in der Tabelle der Konfiguration in beiden READMEs dokumentieren und im Einstellungsdialog einstellbar machen (`src/60-karten-optionen.js`; ein Test vergleicht beides). Der Dialog speichert Abweichungen vom YAML in «Planer Bilder» (Eintrag «Karten-Einstellungen»).
- README: Plus-Funktionen im Block «Familienplaner Plus» direkt unter dem Titel von `README.de.md` und `README.md` beschreiben. Neue Funktionen dort und im CHANGELOG ergänzen.

## Sicherheit und Daten
- Benutzereingaben beim Rendern immer escapen (wie die Basis mit `esc`).
- Keine privaten Termine, Namen oder Kalender-IDs in Logs, Tests, Screenshots oder Issues. Testdaten sind erfunden. Bildschirmfotos von echten Geräten (mit echten Namen) nie ins Repo übernehmen.
- Löschen und Verschieben von Terminen nur nach Bestätigung. Verschieben zwischen Kalendern = neu anlegen + löschen, mit Hinweis (Teilnehmer/Einladungen gehen verloren).

## Entwicklung
- Branches: `main` = nur getestete Releases, `develop` = Integration, Feature-Branches von `develop` mit PR zurück auf `develop`. Kein Force-Push auf `main`/`develop`.
- Vor jedem Commit: `npm run build && npm run check && npm test`, bei Oberflächenänderungen auch `npm run e2e`. CI prüft dasselbe, dazu die HACS-Validierung (`validate.yml`).
- Für jeden Fehler einen Regressionstest, der mit dem alten Stand fehlschlägt. Kalenderlogik (Zeitzonen, ganztägig mit exklusivem Ende, Sommerzeit, Serientermine) mit Tests absichern.
- README-Bildschirmfotos: `npm run screenshots` (alle) bzw. `npm run screenshots -- mobil` (nur passende). Nutzt die Demoseite `tests/harness/demo.html` mit erfundener Familie (Namen aus der Kinderserie «Bluey», keine Bilder oder Zitate daraus), eingefrorener Uhr (So 22.11.2026 14:23, Europe/Berlin) und lokal installierter Schrift Roboto. Nach Änderungen am Aussehen die Bilder neu erzeugen und ansehen. Die Testseite der Browsertests (`tests/harness/index.html`) bleibt davon getrennt.
- Hilfsskripte und Probebilder gehören in ein temporäres Verzeichnis, nie ins Repo-Wurzelverzeichnis.
- Die HACS-Validierung schlägt gelegentlich ohne Grund fehl («keine Bilder in der README»); dann den Job neu starten.

## Versionen und Releases
- Eigene SemVer-Zählung ab `2.0.0`, die Basis (Original 1.17.0) steht im Bundle-Kopf und im CHANGELOG. Pre-Releases: `2.0.0-alpha.N` auf `develop`.
- Release: Version in `package.json`, Abschnitt `## <version>` in `CHANGELOG.md` (Verbesserungen / Fehlerbehebungen / Hinweise zum Update), Bundle neu bauen, PR `develop` → `main`, dann Tag `v<version>`. Der Release-Workflow prüft Tag, Version, Branch und Changelog und hängt das Bundle an. Tags nie verschieben.

## Roadmap
1. **Fundament** – Fork, `develop`, CI, Release-Workflow, Erweiterungsgerüst mit Vertragstest. *(erledigt mit 2.0.0-alpha.1)*
2. **Termine anlegen, bearbeiten, löschen** *(erledigt, am eigenen HA mit CalDAV/SOGo getestet: anlegen, bearbeiten, ganztägig, verschieben, löschen, Serientermin)*
   - «+ Termin» und Tippen auf einen freien Bereich einer Personenspalte öffnet den Dialog.
   - Felder: Titel, Datum, von–bis oder ganztägig, Familienmitglied/Familie → Zielkalender (nur beschreibbare), Ort, Notiz.
   - Bestehender Termin: «Bearbeiten» und «Löschen» im Termin-Dialog statt des Hinweises auf Google Kalender.
   - Nach dem Speichern Cache des Kalenders leeren (`_calInvalidate`) und neu laden.
   - Test am eigenen HA mit CalDAV Complete (SOGo).
3. **Feinschliff** *(erledigt: Verschieben zwischen Kalendern, Englisch, Serientermine «dieser und alle folgenden», verständliche Fehlermeldungen; «alle folgenden» noch am eigenen HA mit CalDAV/SOGo zu testen)*
4. ~~Upstream anbieten~~ – entfällt, das Original-Repository ist nicht mehr öffentlich (Dezember 2026).
5. **Eigenständig** – Fork-Abhängigkeiten gelöst (Upstream-Sync entfernt, README/Installation auf dieses Repo). *(erledigt mit 2.0.0)*
6. **Aufräumen und Alltag** *(erledigt mit 2.1.0 bis 2.2.0)* – Erweiterungen in die Basis übernommen, Terminbilder und Google Fonts entfernt, «Aufgaben» statt «Ämtli», Bring!-Details, Handy-Darstellung, Essensbewertung geräteübergreifend, Blättern in die Vergangenheit, `kinderansicht: false`, neue Bildschirmfotos.
7. **Alle Optionen im Einstellungsdialog** *(erledigt mit 2.3.0; Speichern und Übernahme auf ein zweites Gerät noch am eigenen HA zu testen)*
8. **Offen**
   - «Diesen und alle folgenden» bei Serienterminen am eigenen HA mit CalDAV/SOGo testen.
   - Mehrere Karten auf einem Dashboard: einige Zustände (Ferien, Feiertage, Sprache) gelten in der Basis für alle Karten gemeinsam.
   - Putzplan zurückgestellt: lieber ein bestehendes HA-Projekt verwenden als ihn in die Karte einzubauen.
