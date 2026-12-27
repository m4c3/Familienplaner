# Familienplaner Plus für Home Assistant

🇬🇧 [English version](README.md)

> ## Familienplaner Plus
>
> Familienplaner Plus basiert auf dem Familienplaner von **Waechti** aus der Schweiz (Stand Version 1.17.0). Das Original-Repository ist seit Dezember 2026 nicht mehr öffentlich, deshalb wird die Karte hier eigenständig weiterentwickelt. Danke an Waechti für die grossartige Grundlage! Alles weiter unten stammt aus dem Original und gilt weiterhin, auch die Konfiguration.
>
> **Neu**
>
> - **Termine im Planer anlegen:** Knopf «Termin» in der Kopfzeile. Titel, für wen (Familie oder Person), Kalender (falls die Person mehrere beschreibbare hat), ganztägig oder mit Uhrzeit, Ort und Notiz. Der Termin landet direkt im echten Kalender, z. B. in Google, Local Calendar oder CalDAV. Schneller: freie Stelle in der Spalte einer Person antippen, dann sind Person und Tag (in der Tagesansicht auch die Uhrzeit) schon gewählt; die Datumszelle in der Wochenansicht legt einen Familientermin an diesem Tag an.
> - **Termine bearbeiten und löschen:** Termin antippen → «Bearbeiten» oder «Löschen» (mit Rückfrage). Ein Wechsel zu einer anderen Person verschiebt den Termin in deren Kalender (neu anlegen + alt löschen, mit Hinweis).
> - **Nur, was der Kalender erlaubt:** Bearbeiten erscheint nur, wenn der Kalender es in Home Assistant unterstützt (Attribut `supported_features`: 1 = anlegen, 2 = löschen, 4 = ändern, 7 = alles). Schreibgeschützte Kalender zeigen einen Hinweis. Bei Serienterminen wählt man beim Ändern und Löschen «nur diesen» oder «diesen und alle folgenden». Ob der Kalender «alle folgenden» umsetzt, hängt von der Integration ab; lehnt sie ab, sagt die Karte das verständlich und zeigt die Meldung der Integration.
> - **Blättern mit Pfeilen** ‹ › neben «Heute», auch in die Vergangenheit (Tag, Woche, Monat). Wischen funktioniert jetzt zuverlässig auch am Touchscreen.
> - **Kinderansicht abschaltbar:** `kinderansicht: false` blendet Sterne, Sternenweg und Belohnungen aus (Kachel, Kinderansicht, Einstellungen). Die Aufgaben bleiben.
> - **Alle Optionen im Einstellungsdialog:** Unter ⚙️ «Einstellungen» lassen sich alle Optionen der Karte auch ohne YAML ändern (Reiter «Karte», «Kalender & Listen», «Ferien»; Name, Kalender, Aufgaben, Sterne und Foto-Speicherort je Person unter «Familie»). Gespeichert wird in der Liste «Planer Bilder», für alle Geräte.
> - **Handys:** Das Dashboard passt in die Breite (z. B. Pixel 9). Die Knöpfe oben zeigen auf schmalen Bildschirmen nur ihr Symbol.
> - **Kompakte Ansicht** (optional): `kompakt: true` in der Karten-Konfiguration. Termine stehen einzeilig («15:00 Kino»), der Abfall-Hinweis erscheint als kleines Schild unter dem Datum, die Kopfzeile wird flacher. So passen deutlich mehr Tage auf den Bildschirm.
>
> - **Ohne Terminbilder und ohne Google Fonts:** Die automatischen Fotos auf Terminen (Unsplash), die Bildsuche im Web und eigene Terminbilder sind entfernt, ebenso die Option `kalenderbilder` (ein vorhandener Eintrag wird ignoriert). Die Karte nutzt Systemschriften und lädt von sich aus nichts mehr aus dem Internet. Personenfotos, Belohnungsbilder, Rezeptbilder und die Nacht-Diashow bleiben.
>
> - **Bring!-Einkaufsliste:** Artikelname oder Details antippen, um die Details zu ändern oder zu leeren. Über «+» neue Artikel mit optionalen Details (z. B. Menge oder Sorte) hinzufügen. Für jeden Artikel stehen 1, 2 und 3 Stück zur Schnellauswahl. Liter- und Milliliterangaben werden nicht fest vorgegeben. Passende Detailvorschläge für gängige Produkte sowie Beschreibungen bereits abgehakter Artikel derselben Liste lassen sich per Fingertipp übernehmen und frei ändern. Die Vorschläge werden lokal aus eigenen Beispielen und den von Home Assistant geladenen Artikeln erzeugt, nicht aus der Bring!-Empfehlungs-API. Das Kästchen bleibt zum Abhaken.
>
> **Installation über HACS**
>
> 1. Eine bereits installierte Original-Karte («Familienplaner») in HACS entfernen. Beide gleichzeitig vertragen sich nicht. Dashboards und Konfiguration bleiben erhalten.
> 2. HACS → ⋮ → «Benutzerdefinierte Repositories» → `https://github.com/m4c3/Familienplaner`, Typ «Dashboard».
> 3. «Familienplaner Plus» installieren und den Browser bzw. die App neu laden.
>
> Der Karten-Typ bleibt `custom:familienplaner-card`. Neue Optionen:
>
> ```yaml
> type: custom:familienplaner-card
> kompakt: true   # optional, Standard: false
> kinderansicht: false   # optional, Standard: an (sobald eine Person «sterne:» hat)
> ```
>
> Änderungen: [CHANGELOG.md](CHANGELOG.md) · Lizenz wie das Original: PolyForm Noncommercial 1.0.0, nur nicht-kommerzielle Nutzung.


Ein Wochenplaner für die ganze Familie, gemacht für ein Wandtablet oder Touchdisplay im Hochformat.

![Der Planer in Aktion](bilder/demo.gif)

| Hell | Dunkel |
| --- | --- |
| ![Wochenansicht hell](bilder/hochformat-hell.jpg) | ![Wochenansicht dunkel](bilder/hochformat-dunkel.jpg) |

<details>
<summary>Weitere Ansichten: Sternenweg, Querformat, Tag, Monat</summary>

![Sternenweg hell](bilder/sternenweg-hell.jpg)
![Sternenweg dunkel](bilder/sternenweg-dunkel.jpg)
![Querformat hell](bilder/querformat-hell.jpg)
![Querformat dunkel](bilder/querformat-dunkel.jpg)
![Tagesansicht](bilder/tag-hell.jpg)
![Monatsansicht dunkel](bilder/monat-dunkel.jpg)

</details>

<details>
<summary>Auf dem Handy</summary>

| Woche | Woche dunkel | Tag |
| --- | --- | --- |
| ![Wochenansicht auf dem Handy](bilder/mobil-woche-hell.jpg) | ![Wochenansicht auf dem Handy, dunkel](bilder/mobil-woche-dunkel.jpg) | ![Tagesansicht auf dem Handy](bilder/mobil-tag.jpg) |
| **Neuer Termin** | **Notiz, Bald, Einkauf** | **Aufgaben, Sterne & Ziele** |
| ![Dialog «Neuer Termin» auf dem Handy](bilder/mobil-termin.jpg) | ![Notiz, Bald und Einkaufsliste auf dem Handy](bilder/mobil-kacheln.jpg) | ![Aufgaben und Sterne auf dem Handy](bilder/mobil-aufgaben.jpg) |

</details>

Das Design wechselt automatisch mit dem hellen oder dunklen Thema von Home Assistant.

## Was er kann

- **Woche, Tag und Monat** mit einer Spalte pro Person, jede in ihrer Farbe und mit Foto, in ruhigen, sanften Farben. Die Woche beginnt mit heute, vergangene Tage werden nicht angezeigt. Auf grossen Displays zeigt sie automatisch mehr Tage. Der **Monat** zeigt 5 Wochen ab der laufenden Woche mit lesbaren Einträgen (Farbpunkt + Titel, «+3» wenn es nicht Platz hat); ein Tag antippen öffnet die Tagesansicht.
- **Weitere Familienmitglieder** direkt am Tablet hinzufügen (Name, Farbe, Kalender), z. B. Grosi oder ein Au-pair
- **Wischen** nach links oder rechts blättert zur nächsten oder vorherigen Woche (bzw. Tag, Monat)
- **Essensplan**: nur Abendessen, Mittag am Wochenende oder jeden Tag Mittag und Abend. Die Vorschläge lernen aus dem, was ihr eintragt: Gewohnheiten (z. B. Pizza am Freitag), Lieblingsessen (Herz), Abwechslung nach Art (Pasta, Fisch, Suppe …), eure Bewertungen, Schnelles an vollen Abenden, Suppe an kalten Tagen, Lieblingsessen bei Besuch. Bei jedem Vorschlag steht, warum. «Woche füllen» plant alle leeren Mahlzeiten mit einem Tipp.
- **«Wie war's?»**: Nach dem Essen tippen alle auf 😋, 😐 oder 🤢. Das macht den Kindern Spass, und der Planer lernt, was allen schmeckt.
- **Rezepte mit [Mealie](https://mealie.io)** (optional, kostenlose Rezeptverwaltung als Home-Assistant-Add-on): Rezepte von den meisten Rezeptseiten per Link übernehmen, planen, grosser **Kochmodus** mit Schritten, Timern und Portionen, **Zutaten auf Bring!** für ein Rezept oder die ganze Woche. Jede Woche eine Idee zum Neu-Ausprobieren, und Reste (Rahm, Lauch …) werden in den nächsten Tagen verwertet. Alles in der Essens-Ansicht 🍽️.
- **Einkaufsliste** (z. B. Bring!): abhaken und hinzufügen direkt am Tablet
- **Aufgaben** pro Person, für Kinder mit Sternen. Tägliche Aufgaben werden jede Nacht wieder offen, Aufgaben «Nur einmal» verschwinden nach dem Abhaken.
- **Sterne und Belohnungen**: Jedes Kind sammelt auf eine eigene Belohnung mit Bild und Ziel; kleine Belohnungen (Lolli, Spielzeugauto, Heftli …) lassen sich mit einem Tipp wählen; Sterne gibt es per Tipp oder über die Aufgaben
- **Sterne & Ziele als Poster**: Die Kachel zeigt pro Kind zwei gleich grosse Poster, Tagessterne und grosses Ziel, mit Fortschritt und dezentem Foto der Belohnung im Hintergrund. Antippen öffnet direkt den Sternenweg des Kindes.
- **Sternenweg**: Die Sterne sind ein Spielweg, das Kind steht mit seinem Foto auf seinem Feld, am Ende wartet die Belohnung. Das grosse Ziel hat einen eigenen Weg. Aufgaben von heute als grosse runde Knöpfe; zwischen den Kindern wechselt man oben über die Fotos. Fotos der Belohnungen per Google-Bildersuche oder eigenem Bildlink.
- **Weitere Funktionen für Kinder**: grosses Sternenglas, Tagesaufgaben als Bildkarten (Morgen/Tag/Abend, täglich neu), grosse Ziele wie «4× Töpfchen → Monstertruck» oder «7 Nächte im eigenen Bett» mit eigenen Sternen und eigener Belohnung (jedes Mal oder einmal pro Tag), Sticker-Album, Bonus-Stern nach 5 Tagen am Stück 🔥, Feier mit Konfetti und Ton. Optional zählen Sterne erst nach Eltern-Bestätigung (mit 4-stelligem Code)
- **«Bald» für Kinder**: Bild, Name und grosse Zahl der Tage; antippen zeigt alle kommenden Ereignisse gross (schliesst nach 30 Sekunden)
- **Bald**: Geburtstage, eigene Countdowns, nächste Schulferien und Abfuhrtermine
- **Pinnwand** als Post-it, **Wetter** für heute und morgen, **Feiertage**
- Nachtdienste über Mitternacht erscheinen nur einmal («18:00–06:00»)
- **Geburtstage**: Am Geburtstag eines Familienmitglieds erscheint ein farbiges Band mit Foto, am Foto ein 🎂, und der Planer feiert einmal mit Konfetti. Das Datum kommt aus den Einstellungen oder aus einem Geburtstags-Termin im Kalender.
- **Nachtmodus**: Nachts (Zeitfenster frei wählbar) eine ruhige, dunkle Uhr oder eine Diashow mit euren Familienfotos aus dem Medien-Ordner von Home Assistant. Antippen zeigt den Planer für 2 Minuten.
- **Einstellungen** (Knopf ⚙️ oben): Familienmitglieder mit Foto, Farbe und Kalendern (hinzufügen, ausblenden, löschen), Kinder & Sterne, Lieblingsessen, ausgeblendete Einträge, Ausrichtung und dunkles Design an einem Ort. Mit Eltern-Code geschützt, falls einer gesetzt ist.
- Hoch- und Querformat, helles und dunkles Design (wahlweise automatisch nach Sonnenuntergang)
- Deutsch und Englisch (richtet sich nach der Sprache von Home Assistant)

Termine werden nur angezeigt; bearbeitet werden sie wie gewohnt im Kalender (z. B. Google Kalender).

## Voraussetzungen

- Home Assistant 2025.4 oder neuer
- Kalender in Home Assistant, z. B. Google Kalender über **Remote Calendar** (siehe unten)
- Optional: Bring! (Integration «Bring!»), eine Wetter-Integration (Standard: `weather.forecast_home`)

## Installation

### Variante A: über HACS

1. HACS → oben rechts ⋮ → **Benutzerdefinierte Repositories** → `https://github.com/m4c3/Familienplaner` eintragen, Typ **Dashboard**.
2. «Familienplaner Plus» suchen und herunterladen.
3. Weiter mit Schritt 3 unten.

### Variante B: von Hand

1. Die Datei `familienplaner-plus.js` von der Seite [Releases](https://github.com/m4c3/Familienplaner/releases) herunterladen und nach `/config/www/familienplaner/` kopieren (Ordner anlegen; Zugriff z. B. über das Add-on «Samba share» oder «File editor»).
2. Die Karte als Ressource eintragen: **Einstellungen → Dashboards → ⋮ → Ressourcen → Ressource hinzufügen**
   - URL: `/local/familienplaner/familienplaner-plus.js?v=1`
   - Typ: JavaScript-Modul

   (Wird «Ressourcen» nicht angezeigt: im eigenen Benutzerprofil den **Erweiterten Modus** einschalten.)

   Bei einem Update die Datei ersetzen und die Zahl hinter `?v=` erhöhen.

### Schritt 3: Helfer und Automationen

1. `beispiel/familienplaner_paket.yaml` als `/config/packages/familienplaner.yaml` speichern.
2. In `configuration.yaml` prüfen, ob Pakete geladen werden:
   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   ```
3. Home Assistant neu starten.

### Schritt 4: Dashboard

Entweder `beispiel/familienplaner_dashboard.yaml` als eigenes YAML-Dashboard verwenden (Anleitung steht oben in der Datei), oder in einem bestehenden Dashboard eine neue Ansicht vom Typ **Panel** anlegen und eine Karte **Manuell** mit dem Inhalt ab `type: custom:familienplaner-card` einfügen.

Danach Namen, Farben und Kalender der Personen anpassen.

### Schritt 5: Listen anlegen

Beim ersten Öffnen zeigt der Planer oben **«Jetzt anlegen»**. Ein Tipp legt automatisch an:
- den Kalender «Essensplan»
- die Listen «Countdowns», «Planer Bilder» und «Aufgaben …»

Dafür muss man als Administrator angemeldet sein.

## Rezepte mit Mealie (optional)

1. Einstellungen → Add-ons → Add-on-Store → **Mealie** (Home Assistant Community Add-ons) installieren und starten. Die Rezeptfotos lädt der Planer über Home Assistant selbst (für Admin-Benutzer). Nur wenn du am Tablet mit einem Benutzer ohne Admin-Rechte angemeldet bist: in den Netzwerk-Einstellungen des Add-ons Port 9925 freigeben.
2. Mealie in der Seitenleiste öffnen, Konto einrichten, dann Profil → **API-Tokens** → Token erstellen.
3. Einstellungen → Geräte & Dienste → **Mealie** (meist als «Entdeckt» angezeigt) → Token einfügen.
4. Planer neu laden. Der Knopf 🍽️ öffnet die Essens-Ansicht; unter Einstellungen → Essen wählst du Mahlzeiten und Portionen.

## Google Kalender einbinden (ohne Google-Cloud-Projekt)

Für jeden Kalender:
1. In Google Kalender **im Browser**: Einstellungen → Kalender wählen → «Kalender integrieren» → **Privatadresse im iCal-Format** kopieren (enthält `/private-`, nicht `/public/`).
2. In Home Assistant: Einstellungen → Geräte & Dienste → Integration hinzufügen → **Remote Calendar**, Name wie im Planer eingetragen (z. B. «Mama»), Adresse einfügen.

Die Automation im Paket holt alle 15 Minuten neue Termine. Die Privatadresse ist wie ein Schlüssel zum Kalender und sollte nicht weitergegeben werden.

> **Hinweis:** Über «Remote Calendar» eingebundene Kalender sind nur lesbar. Um Termine im Planer anzulegen und zu bearbeiten, einen beschreibbaren Kalender verwenden, z. B. **Local Calendar**, **CalDAV** oder die Integration **Google Calendar**.

## Bedienung am Tablet

| Was | Wie |
|---|---|
| Einstellungen öffnen | Knopf ⚙️ «Einstellungen» oben rechts |
| Familienmitglied hinzufügen, ändern, ausblenden oder löschen | Einstellungen → Familie (oder «+ Person» oben links in der Wochenansicht) |
| Name, Kalender, Aufgabenliste oder Sterne einer Person ändern | Einstellungen → Familie → «Bearbeiten» |
| Übrige Optionen der Karte ändern | Einstellungen → Karte / Kalender & Listen / Ferien |
| Person aus- oder einblenden | Foto antippen |
| Foto, Ausschnitt und Farbe ändern | lange auf das Foto drücken (Foto verschieben und vergrössern) |
| Termin ansehen, bearbeiten oder löschen | Termin antippen → «Bearbeiten» oder «Löschen» |
| Essen eintragen | beim Tag auf «Essen planen» tippen |
| Pinnwand schreiben | Post-it antippen |
| Countdown hinzufügen | «+» bei «Bald» |
| Alle kommenden Ereignisse gross anzeigen | Kachel «Bald» antippen |
| Eintrag bei «Bald» ausblenden | in der grossen Ansicht den Eintrag antippen |
| Hoch- oder Querformat, dunkles Design, Nachtmodus | Einstellungen → Anzeige (gilt für dieses Gerät) |
| Geburtstag eintragen | Einstellungen → Familie → 🎂 |
| Lieblingsessen verwalten, ausgeblendete Einträge zurückholen | Einstellungen → Essen / Bald |
| Nächste / vorherige Woche | im Kalender nach links / rechts wischen |
| Stern geben | Stern-Knopf beim Kind |
| Sternenweg eines Kindes öffnen | in der Kachel «Sterne & Ziele» auf ein Poster des Kindes tippen |
| Zum anderen Kind wechseln | oben im Sternenweg auf das Foto des anderen Kindes tippen |
| Foto einer Belohnung ändern | im Sternenweg auf die Belohnung am Ende des Wegs tippen → «Bei Google suchen» oder Bildlink einfügen |
| Aufgabe nur einmal | beim Hinzufügen «1× Nur einmal» wählen |
| Aufgaben, Ziele, Eltern-Code einstellen | in der Kinder-Ansicht auf ⚙️ |
| Belohnung festlegen oder einlösen | im Sternenweg auf die Belohnung am Ende des Wegs tippen |
| Lieblingsessen markieren | im Essen-Fenster auf das Herz tippen; ✕ bei einem Vorschlag = nicht mehr vorschlagen |

## Einstellungen der Karte

Alle Optionen lassen sich im YAML oder unter ⚙️ «Einstellungen» setzen. Was im Dialog geändert wurde, geht dem YAML vor und gilt für alle Geräte (gespeichert in der Liste «Planer Bilder»); «Wie in der Konfiguration» stellt den Wert aus dem YAML wieder her. Die YAML-Datei selbst wird nicht verändert. Ausnahme: `bilderliste` gilt im Dialog nur für das jeweilige Gerät, weil in dieser Liste die Einstellungen liegen. Die Reihenfolge der Personen kommt aus dem YAML.

| Option | Bedeutung |
|---|---|
| `personen` | Liste mit `name`, `farbe`, `foto` (input_text), `kalender` (Namen oder Entity-IDs; ein Teil des Namens genügt), `aufgaben` (Listenname; der frühere Schlüssel `aemtli` funktioniert weiter), `sterne` (Counter, optional) |
| `familie` | gemeinsamer Kalender, erscheint als Band über alle Spalten |
| `geburtstage` | Kalender mit Geburtstagen |
| `essensplan`, `countdowns`, `bilderliste` | Namen der lokalen Kalender/Listen |
| `bring` | Liste von To-do-Entitäten; leer = alle Bring!-Listen |
| `aussentemperatur` | eigener Aussenfühler für die heutige Temperatur (Standard: Sensor «Aussentemperatur», sonst die Wetter-Entität); `false` = immer die Wetter-Entität |
| `wetter`, `abfall`, `notiz` | Entitäten für Wetter, Abfallsensor und Pinnwand |
| `schulferien` | Liste `{von, bis, name}` (JJJJ-MM-TT, «bis» inklusive) |
| `schulferien_kalender` | Kalender mit ganztägigen Ferienterminen, z. B. ein iCal der Schule |
| `feiertage` | Auswahl der Feiertage (siehe Beispiel-Dashboard); `[]` blendet alle aus |
| `eigene_feiertage` | zusätzliche Tage `{datum, name}` |
| `kinderansicht` | `false` schaltet Sterne, Sternenweg und Belohnungen ab: keine Kachel «Sterne & Ziele», keine Kinderansicht, kein Reiter «Kinder & Sterne» in den Einstellungen (Standard: an, sobald eine Person `sterne:` hat). Aufgaben bleiben |
| `kompakt` | `true` = kompakte Ansicht mit einzeiligen Terminen (Standard: `false`) |
| `personen_hinzufuegen` | `false` blendet den Knopf «+ Person» aus (Standard: sichtbar). Am Tablet hinzugefügte Personen werden in der Liste «Planer Bilder» gespeichert |
| `dunkel` | `auto` (wie Home Assistant, Standard), `sonne` (dunkel zwischen Sonnenuntergang und -aufgang), `hell` oder `dunkel`. Pro Gerät änderbar unter Einstellungen → Anzeige |
| `mahlzeiten` | `abend` (nur Abendessen, Standard), `wochenende` (am Wochenende auch Mittag) oder `immer` (Mittag und Abend). Auch unter Einstellungen → Essen änderbar |
| `sprache` | `auto` (wie Home Assistant, Standard), `de` oder `en` |
| `zuhause_link`, `zuhause_name` | Knopf oben, der zu einem anderen Dashboard wechselt, z. B. `zuhause_link: /dashboard-zuhause` (Pfad aus der Adresszeile). Ohne `zuhause_link` kein Knopf |

### Abfall

Die Termine stehen im Sensor `sensor.familienplaner_abfall` (Datei `familienplaner_paket.yaml`) als Liste `{d: Datum, t: Art}`. Die Daten der eigenen Gemeinde dort eintragen. Eine Push-Nachricht am Vorabend ist vorbereitet; dafür in der Automation die eigene `notify.mobile_app_…`-Aktion eintragen und sie aktivieren.

## Gut zu wissen

- **Bilder**: Eigene Fotos bleiben in Home Assistant (Liste «Planer Bilder»). Aus dem Internet kommen nur Bilder, deren Link du selbst einfügst, und Rezeptbilder aus deinem Mealie.
- **Schriften**: Die Karte nutzt die Systemschriften des Geräts, es werden keine Schriften nachgeladen.
- **Daten**: Termine, Fotos, Essensplan und Pinnwand bleiben in deinem Home Assistant. Die Karte sendet nichts an fremde Server.

## Lizenz

[PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0): kostenlos nutzen, anpassen und weitergeben für nicht-kommerzielle Zwecke (z. B. für die eigene Familie). Verkaufen oder kommerziell nutzen ist nicht erlaubt. Details in `LICENSE`.

Required Notice: Copyright (c) 2026 Waechti. Die Erweiterungen von Familienplaner Plus stehen unter derselben Lizenz.

## Unterstützen

Fehler gefunden oder eine Idee? Gerne als [Issue](https://github.com/m4c3/Familienplaner/issues) melden.
