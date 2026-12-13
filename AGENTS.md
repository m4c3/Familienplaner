# Familienplaner Plus – Richtlinien für Mitwirkende und Agents

## Produkt und Ziel
- Fork von [Waechti/Familienplaner](https://github.com/Waechti/Familienplaner), einer Lovelace-Karte für Home Assistant.
- Kernziel des Forks: **echte Kalendertermine direkt im Familien-Dashboard anlegen, bearbeiten und löschen** – mit Auswahl von Familienmitglied bzw. Zielkalender. Die Termine landen in den bestehenden HA-Kalendern (z. B. CalDAV Complete mit Mailcow/SOGo, aber auch Google, Local Calendar).
- Design und alle vorhandenen Funktionen der Upstream-Karte bleiben erhalten. Upstream-Änderungen werden laufend übernommen.
- Abholungen werden ausschliesslich im [Family Pickup Planner](https://github.com/m4c3/ha-family-pickup-planner) gepflegt, nie in dieser Karte. Höchstens Anzeige über dessen schreibgeschützte Kalender-Entität, keine eigene Pickup-Logik.

## Lizenz
- PolyForm Noncommercial 1.0.0 (siehe `LICENSE`). Nur nicht-kommerzielle Nutzung, keine Weitergabe ohne Lizenzhinweis und «Required Notice».
- Das Gesamtwerk bleibt PolyForm NC. Keinen Code aus diesem Repo in MIT-Projekte (z. B. den Pickup Planner) übernehmen.
- `LICENSE` nicht ändern. Generierte Dateien tragen die Required Notice im Kopf (`scripts/build.mjs`).

## Architektur
- `dist/familienplaner-card.js`: **Upstream-Datei, wird nie von Hand geändert.** Nur per Upstream-Merge aktualisiert, damit Merges konfliktfrei bleiben.
- `src/*.js`: Erweiterungen, werden in Dateinamen-Reihenfolge an die Upstream-Datei angehängt. `00-core.js` stellt `__FP_PLUS__.patch(name, wrap)` bereit.
- `dist/familienplaner-plus.js`: generiertes Bundle (`npm run build`), wird committet und ist die von HACS geladene Datei (`hacs.json`). Element-Name bleibt `custom:familienplaner-card`, bestehende Dashboards laufen unverändert weiter. Nicht gleichzeitig mit der Original-Karte installieren.
- Erweiterungen hängen sich an die Upstream-Klasse (`customElements.get("familienplaner-card")`) und überschreiben nur Methoden aus `UPSTREAM_CONTRACT` in `src/00-core.js`. Neue Abhängigkeit von einer Upstream-Methode → in den Vertrag aufnehmen. Fehlt eine Methode, schaltet sich Plus ab statt die Karte zu brechen, und der Vertragstest schlägt fehl.
- Kalender schreiben nur über die HA-WebSocket-API (`calendar/event/create|update|delete`). Bearbeiten nur anbieten, wenn `supported_features` der Entität es meldet (1 = anlegen, 2 = löschen, 4 = ändern). Nichts annehmen, was eine bestimmte Integration angeblich kann.
- Keine Laufzeit-Abhängigkeiten, Vanilla JS wie upstream. Unit-Tests mit `node:test` ohne Pakete (`npm test`); Browsertests mit Playwright als einziger Entwicklungs-Abhängigkeit (`npm run e2e`, Testseite `tests/harness/` mit simuliertem hass, Bildschirmfotos als CI-Artefakt). Die CI nutzt das Playwright-Container-Image; beim Update von Playwright Version in `package.json` und Image-Tag in `ci.yml` gemeinsam ändern.
- Neue Oberflächentexte: Deutsch und Englisch in der Erweiterung selbst (das Upstream-Wörterbuch ist nicht erreichbar).
- README: Fork-Funktionen nur im Block «Familienplaner Plus» direkt unter dem Titel von `README.de.md` und `README.md` beschreiben, den Rest wie upstream lassen (konfliktarme Merges). Neue Funktionen dort und im CHANGELOG ergänzen.

## Sicherheit und Daten
- Benutzereingaben beim Rendern immer escapen (wie upstream mit `esc`).
- Keine privaten Termine, Namen oder Kalender-IDs in Logs, Tests, Screenshots oder Issues. Testdaten sind erfunden.
- Löschen und Verschieben von Terminen nur nach Bestätigung. Verschieben zwischen Kalendern = neu anlegen + löschen, mit Hinweis (Teilnehmer/Einladungen gehen verloren).

## Entwicklung
- Branches: `main` = nur getestete Releases, `develop` = Integration, Feature-Branches von `develop` mit PR zurück auf `develop`. Kein Force-Push auf `main`/`develop`.
- Upstream-Sync: täglicher Workflow öffnet PRs `upstream-sync/<sha>` auf `develop`. Mit **Merge-Commit** mergen (nicht squash), sonst geht die Herkunft verloren und der nächste Sync kollidiert. Lokal: `git fetch upstream && git merge upstream/main`. Das Remote `upstream` hat keine Push-URL.
- Vor jedem Commit: `npm run build && npm run check && npm test`, bei Oberflächenänderungen auch `npm run e2e`. CI prüft dasselbe, dazu die HACS-Validierung (upstream-Workflow `validate.yml`, unverändert).
- Für jeden Fehler einen Regressionstest. Kalenderlogik (Zeitzonen, ganztägig mit exklusivem Ende, Sommerzeit, Serientermine) mit Tests absichern.
- Allgemein nützliche Erweiterungen so bauen, dass sie upstream angeboten werden können (unabhängig vom Kalender-Typ, keine fork-spezifischen Abhängigkeiten).

## Versionen und Releases
- Eigene SemVer-Zählung ab `2.0.0`, die Upstream-Basis steht im Bundle-Kopf und im CHANGELOG. Pre-Releases: `2.0.0-alpha.N` auf `develop`.
- Release: Version in `package.json`, Abschnitt `## <version>` in `CHANGELOG.md` (Verbesserungen / Fehlerbehebungen / Hinweise zum Update), Bundle neu bauen, PR `develop` → `main`, dann Tag `v<version>`. Der Release-Workflow prüft Tag, Version, Branch und Changelog und hängt das Bundle an. Tags nie verschieben.

## Roadmap
1. **Fundament** – Fork, `develop`, CI, Upstream-Sync, Release-Workflow, Erweiterungsgerüst mit Vertragstest. *(erledigt mit 2.0.0-alpha.1)*
2. **Termine anlegen, bearbeiten, löschen** *(erledigt, am eigenen HA mit CalDAV/SOGo getestet: anlegen, bearbeiten, ganztägig, verschieben, löschen, Serientermin)*
   - «+ Termin» und Tippen auf einen freien Bereich einer Personenspalte öffnet den Dialog.
   - Felder: Titel, Datum, von–bis oder ganztägig, Familienmitglied/Familie → Zielkalender (nur beschreibbare), Ort, Notiz.
   - Bestehender Termin: «Bearbeiten» und «Löschen» im Termin-Dialog statt des Hinweises auf Google Kalender.
   - Nach dem Speichern Cache des Kalenders leeren (`_calInvalidate`) und neu laden.
   - Test am eigenen HA mit CalDAV Complete (SOGo).
3. **Feinschliff** – Serientermine «dieser und folgende» (bisher nur «nur dieser»), Fehlermeldungen der Integration verständlich anzeigen, Konfigurationsoption zum Abschalten der Bilder an Terminen (automatisches Finden von Bildern und Knopf «Bild zuweisen»). *(Verschieben zwischen Kalendern und Englisch erledigt.)*
4. **Upstream anbieten** – Issue/PR bei Waechti mit der kalenderunabhängigen Terminbearbeitung.
