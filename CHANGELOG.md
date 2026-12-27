# Changelog – Familienplaner Plus

Familienplaner Plus basiert auf dem Familienplaner von Waechti (Stand 1.17.0). Das Original-Repository ist seit
Dezember 2026 nicht mehr öffentlich; seither wird die Karte hier eigenständig weiterentwickelt.

## 2.3.0-alpha.1

Vorabversion zum Testen.

Alle Optionen der Karte lassen sich im Einstellungsdialog ändern, ohne YAML.

### Verbesserungen
- **Alle Optionen im Einstellungsdialog:** Was bisher nur im YAML ging, lässt sich jetzt unter ⚙️ «Einstellungen» ändern. Neue Reiter «Karte» (Sprache, dunkles Design, kompakte Ansicht, Kinderansicht, «+ Person», Knopf zu einem anderen Dashboard), «Kalender & Listen» (Familie, Geburtstage, Essensplan, Countdowns, Einkaufslisten, Wetter, Aussentemperatur, Abfall, Pinnwand, Bilderliste) und «Ferien» (Schulferien, Feiertage, eigene Feiertage). Die Werte liegen in der Liste «Planer Bilder», gelten für alle Geräte und gehen dem YAML vor; jede Option lässt sich auf das YAML zurücksetzen. `bilderliste` gilt im Dialog nur pro Gerät.
- **Personen vollständig bearbeiten:** Name, Kalender, Aufgabenliste, Sterne-Zähler und Speicherort des Fotos unter Einstellungen → Familie → «Bearbeiten». Personen aus dem YAML lassen sich entfernen und wieder zurückholen.
- Änderungen an den Einstellungen kommen auf anderen Geräten nach spätestens fünf Minuten an, ohne neu zu laden.

### Fehlerbehebungen
- Beim Umbenennen einer Person bleiben Farbe, Aufgaben, Belohnung und Geburtstag erhalten (bisher nur das Foto).
- Eingaben in den Einstellungen gehen nicht mehr verloren, wenn sich der Planer währenddessen neu zeichnet.
- Wird die Karten-Konfiguration im laufenden Betrieb geändert, bleiben am Tablet hinzugefügte Personen sichtbar.
- Lange Kalendernamen laufen in den Auswahllisten nicht mehr aus ihrem Feld. E-Mail-Adressen im Namen (CalDAV) werden dort weggelassen, solange der Name eindeutig bleibt.

### Hinweise zum Update
- In HACS über ⋮ → «Erneut herunterladen» die Version v2.3.0-alpha.1 wählen und die Seite neu laden (in der HA-App ggf. Cache leeren). Bestehende Konfigurationen laufen ohne Änderung weiter; solange im Dialog nichts geändert wird, gilt das YAML.
- Auf allen Geräten aktualisieren: Ältere Versionen kennen die im Dialog geänderten Optionen nicht und zeigen weiter die Werte aus dem YAML.
- Zum Speichern braucht es die Liste «Planer Bilder». Wer eine Option im Dialog geändert hat und danach das YAML anpasst, setzt sie im Dialog mit «Wie in der Konfiguration» zurück, sonst gilt weiter der Wert aus dem Dialog.

## 2.2.0

Zurückblättern in die Vergangenheit, Kinderansicht abschaltbar, Familien-Symbol in allen Ansichten und eine aufgeräumte Kinderansicht am Handy.

### Verbesserungen
- **Blättern in die Vergangenheit:** Mit ‹ und Wischen geht es jetzt auch zurück, Tag für Tag, Woche für Woche (Montag bis Sonntag) und Monat für Monat. Vorher war bei heute Schluss.
- **Kinderansicht abschaltbar:** Neue Option `kinderansicht: false` blendet Sterne, Sternenweg und Belohnungen ganz aus (Kachel «Sterne & Ziele», Kinderansicht, Reiter «Kinder & Sterne» in den Einstellungen). Die Aufgaben bleiben.
- **Familie in Woche und Monat mit Haus-Symbol** wie in der Tagesansicht statt eines farbigen Quadrats.
- **Kinderansicht am Handy aufgeräumt:** oben Foto, Name und ✕, darunter in einer Reihe Sterne, Geschwister, Album und Einstellungen. Abstand zur Statusleiste des Handys. Die Figur am Anfang des Sternenwegs wird nicht mehr am linken Rand abgeschnitten.

### Hinweise zum Update
- In HACS auf 2.2.0 aktualisieren und die Seite neu laden (in der HA-App ggf. Cache leeren). Bestehende Konfigurationen laufen ohne Änderung weiter.
- Wer Sterne und Kinderansicht nicht braucht, schaltet sie mit `kinderansicht: false` ab.

### Intern
- Demoseite: Der Ersatz für `ha-icon` hat wie in Home Assistant keine feste Grösse mehr, damit die Bildschirmfotos Symbole in Kreisen richtig zeigen.

## 2.1.1

Korrekturen nach 2.1.0: Essensbewertung, Handy-Darstellung der Gerichte, Hinweis bei Serienterminen.

### Verbesserungen
- Verständlicherer Hinweis im Termin-Dialog bei Serienterminen: «Serientermine lassen sich nicht zu einer anderen Person oder in einen anderen Kalender verschieben.» (statt «Person und Kalender bleiben gleich»).

### Fehlerbehebungen
- **Essensbewertung:** Wird «Wie war das Essen?» mit ✕ geschlossen, bleibt die Leiste auf allen Geräten zu, nicht nur auf dem Gerät, auf dem geklickt wurde. Gespeichert wird das beim Gericht in der Liste «Planer Bilder». Das ✕ sitzt jetzt mittig im Kreis.
- **Handy:** Gerichte in der Datumsspalte haben höchstens zwei Zeilen und enden danach mit «…» (vorher drei). Dadurch wird die Tageszeile durch ein langes Gericht nicht mehr höher. Den vollen Namen zeigt die Tagesansicht.

### Hinweise zum Update
- In HACS auf 2.1.1 aktualisieren und die Seite neu laden (in der HA-App ggf. Cache leeren). Keine Konfigurationsänderung nötig.
- Mit ✕ geschlossene Essensbewertungen werden jetzt beim Gericht in «Planer Bilder» gespeichert (im selben Eintrag «Essen ★ …» wie die Bewertungen).

## 2.1.0

Aufgeräumte Basis ohne Anfragen an fremde Server, «Aufgaben» statt «Ämtli», Bring!-Details und bessere Handy-Darstellung.

### Verbesserungen
- Einstellungen zeigen die Version von Familienplaner Plus statt 1.17.0; nur noch ein Banner in der Browser-Konsole.
- Hinweise bei fehlenden Kalendern empfehlen beschreibbare Kalender (Local Calendar, CalDAV) statt des nur lesbaren «Remote Calendar». Die README weist darauf hin, dass «Remote Calendar» nur lesbar ist.
- **Bring!-Einkaufsliste:** Artikel mit optionalen Details anlegen und vorhandene Details direkt bearbeiten oder leeren. Artikelname und Details öffnen den Dialog; das Kästchen hakt weiterhin ab. Stückzahlen 1, 2 und 3 für alle Artikel; keine fest vorgegebenen Liter- oder Milliliterangaben. Produktspezifische Detailvorschläge (lokale Beispiele) und frühere Beschreibungen derselben Liste per Fingertipp übernehmen; keine weiteren Zugangsdaten oder API-Aufrufe.
- **Keine Anfragen an fremde Server mehr:** Google Fonts werden nicht mehr geladen, die Karte nutzt Systemschriften. Terminbilder (automatische Unsplash-Fotos, Bildsuche bei Unsplash und Wikimedia Commons, eigene Bilder und Emojis zu Terminen, «Bild zuweisen», lange drücken auf einen Termin, Einstellungen → Bilder) sind entfernt.
- Der Termin-Dialog zeigt nicht mehr den veralteten Hinweis «Termine werden in Google Kalender bearbeitet.».

### Fehlerbehebungen
- Zeitgeber laufen nach dem Entfernen der Karte nicht mehr weiter (Mealie-Sitzung, Nachtanzeige, Koch-Timer, Kinderansicht, Meldungen); ein laufender Koch-Timer wird nach erneutem Einhängen fortgesetzt.
- Ein fehlgeschlagener Abruf eines Kalenders leert die Schulferien nicht mehr; Kalenderfehler gelten nie als leerer Kalender (Kalender-Cache in die Basis übernommen).
- Schlägt Abhaken in Einkaufsliste oder Aufgaben fehl, erscheint eine Meldung und die Liste wird neu geladen, statt dass der Eintrag halb ausgeblendet bleibt.
- **Handy:** Gerichte in der Datumsspalte stehen unter dem Symbol und brechen nicht mehr mitten im Wort um («Pizz|a»). Termine in der Woche haben weniger Innenabstand, damit mehr ganze Wörter passen; sehr lange Wörter wie «Schwimmkurs» können in schmalen Spalten weiterhin umbrechen. Die Tagesansicht zeigt in schmalen Spalten nur die Anfangszeit, statt «11:00–12:00» abzuschneiden.

### Hinweise zum Update
- In HACS auf 2.1.0 aktualisieren und die Seite neu laden (in der HA-App ggf. Cache leeren). Bestehende Konfigurationen laufen ohne Änderung weiter.
- **«Ämtli» heisst jetzt «Aufgaben»** (Kachel, Dialoge, Beispiele). Neuer Schlüssel bei den Personen: `aufgaben:`; der bisherige `aemtli:` wird weiterhin gelesen, bestehende Dashboards laufen unverändert. Neue Listen heissen «Aufgaben …»; bestehende «Ämtli …»-Listen funktionieren weiter. Wer das Paket `familienplaner_paket.yaml` aktualisiert: Das nächtliche Zurücksetzen erfasst Listen, deren Name mit «Aufgaben » oder «Ämtli » (mit Leerzeichen) beginnt; eine eigene Liste mit genau so einem Namen würde ebenfalls zurückgesetzt.
- Terminbilder und die Option `kalenderbilder` gibt es nicht mehr. Ein vorhandener Eintrag `kalenderbilder:` in der YAML-Konfiguration (ebenso `bilder:` bei einer Person) wird einfach ignoriert.
- Google Fonts werden nicht mehr geladen; Schriften sehen je nach Gerät etwas anders aus.
- Personenfotos, Belohnungsbilder im Sternenweg, Rezeptbilder (Mealie) und die Nacht-Diashow bleiben. Die Liste «Planer Bilder» wird weiter gebraucht. Alte Einträge für Terminbilder (Stichwort → Bild) und «Bildsuche-Einstellungen» darin werden nicht mehr verwendet und können gelöscht werden.
- In der Belohnungsauswahl entfallen die Themenfotos; Emoji, Schnellwahl und eigenes Foto per Link bleiben.
- **Tagesansicht und Antippen freier Stellen intern umgebaut:** Spuren überlappender Termine, kurze Termine und die antippbaren Flächen erzeugt jetzt die Karte selbst statt nachträglicher Textersetzung. Aussehen und Verhalten bleiben gleich. Wer per card-mod eigene Stile setzt: `.tev.fpp-kurz` heisst jetzt `.tev.kurz`, `data-act="fpp-slot"` jetzt `data-act="slot"` (`data-slot-key`, `data-slot-day`, `data-slot-h0`).

### Intern
- Neue Bildschirmfotos (reproduzierbar mit `npm run screenshots`): aktuelle Karte mit erfundener Demo-Familie (Namen angelehnt an die Kinderserie «Bluey»), «Aufgaben», verbundener Bring!-Liste mit Details, Knopf «Termin» und Blätterpfeilen. Neu auch Bilder der Handy-Ansicht (Woche hell/dunkel, Tag, «Neuer Termin», Kacheln) in den READMEs. Demoseite `tests/harness/demo.html` mit eigenen Demo-Daten; die Testseite der Browsertests bleibt unverändert. Demo-Texte auf Hochdeutsch («Eis essen» statt «Glace essen», «Fischstäbchen», «Bioabfall» usw.).
- Handy-Darstellung, Avatar-Kreise und kleine Stilkorrekturen (früher `src/25-mobil.js`, `src/27-korrekturen.js`) stehen jetzt direkt im Stil der Basis. Die Einkaufszeilen mit Kästchen und Stift zeichnet die Basis selbst (`_shopPanel`), Plus liefert nur noch Dialog und Vorschläge. Die Listen-ID im Reiter der Einkaufsliste wird jetzt escaped. Aussehen und Verhalten unverändert.
- Kopfzeile ohne Umwege: Blätterpfeile ‹ ›, Wischen über Pointer- und Touch-Ereignisse (höchstens ein Schritt pro Geste) und der Abfall-Hinweis unter dem Datum im kompakten Modus kommen jetzt direkt aus der Basis statt nachträglich ins HTML eingefügt zu werden. Der Knopf «Termin» hängt sich über `_headerExtraButtons()` an. Erweiterungen `30-kompakt` und `40-navigation` entfallen; Aussehen und Verhalten unverändert.

## 2.0.0

Erste stabile Version von Familienplaner Plus. Basiert auf dem Familienplaner 1.17.0 von Waechti. Fasst die Vorabversionen 2.0.0-alpha.1 bis alpha.4 zusammen (Details dort).

### Verbesserungen
- **Termine direkt im Planer anlegen, bearbeiten und löschen:** Knopf «Termin» in der Kopfzeile oder eine freie Stelle in der Spalte einer Person antippen. Titel, für wen (Familie oder Person), Kalender, ganztägig oder mit Uhrzeit, Ort, Notiz. Die Termine landen im echten Kalender (z. B. CalDAV, Local Calendar, Google). Bearbeiten nur, wenn der Kalender es in Home Assistant erlaubt (`supported_features`).
- **Verschieben** zu einer anderen Person bzw. in einen anderen Kalender (neu anlegen + alt löschen, mit Rückfrage).
- **Serientermine:** «nur diesen» oder «diesen und alle folgenden» beim Bearbeiten und Löschen.
- **Verständliche Fehlermeldungen** statt roher Meldungen der Integration.
- **Zeitzonen und Zeitumstellung:** doppelte Uhrzeiten im Herbst werden nachgefragt, Termine über Mitternacht möglich, ganztägige Termine behalten ihre Dauer.
- **Kompakte Ansicht** (`kompakt: true`), **Terminbilder abschaltbar** (`kalenderbilder: false`), **Blättern mit Pfeilen**, zuverlässiges Wischen am Touchscreen.
- Kalender zuverlässiger: bei Abruffehlern bleiben die zuletzt geladenen Termine sichtbar.
- Deutsch und Englisch, helles und dunkles Design.

### Fehlerbehebungen
- Zahlreiche Darstellungsfehler auf Handys und Tablets behoben (Kopfzeile, Kacheln, Avatar-Kreise, senkrechtes Scrollen, Tagesansicht mit überlappenden Terminen), dazu einige Fehler des Originals (Kinderansicht, Essen im dunklen Design). Einzelheiten in den Vorabversionen unten.

### Hinweise zum Update
- **Eigenständig:** Das Original-Repository ist seit Dezember 2026 nicht mehr öffentlich. Familienplaner Plus wird hier weiterentwickelt; Installation und Fehlermeldungen über `m4c3/Familienplaner`. Lizenz (PolyForm Noncommercial 1.0.0) und Hinweis auf Waechti als Urheber der Grundlage bleiben.
- Von einer Vorabversion: in HACS auf 2.0.0 aktualisieren, Seite neu laden (in der HA-App ggf. Cache leeren). Keine Konfigurationsänderung nötig.
- Vom Original «Familienplaner»: Original-Karte in HACS entfernen, `https://github.com/m4c3/Familienplaner` als benutzerdefiniertes Repository (Typ Dashboard) hinzufügen und «Familienplaner Plus» installieren. Karten-Typ und Konfiguration bleiben gleich.
- Installation von Hand: `familienplaner-plus.js` aus den Releases verwenden.
- «Diesen und alle folgenden» bei Serienterminen hängt von der Kalender-Integration ab; bitte einmal an einem Test-Serientermin prüfen.

## 2.0.0-alpha.4

Basiert auf Familienplaner 1.17.0.

### Verbesserungen
- **Serientermine «dieser und alle folgenden»:** Beim Bearbeiten wählt man «nur diesen Termin» (vorgewählt) oder «diesen und alle folgenden», beim Löschen «Nur diesen» oder «Diesen und alle folgenden». Die Karte schickt dafür `recurrence_range: THISANDFUTURE` an Home Assistant; ob der Kalender das umsetzt, hängt von der Integration ab.
- **Verständliche Fehlermeldungen:** Statt der rohen Meldung der Integration steht dort, was passiert ist (keine Verbindung, Kalender erlaubt das nicht, Kalender fehlt, Termin gibt es nicht mehr, Änderung abgelehnt …), die Meldung der Integration darunter. Ist der Termin inzwischen anderswo geändert worden, lädt die Ansicht neu.

### Hinweise zum Update
- Pre-Release zum Testen. In HACS bei «Familienplaner Plus» Beta-Versionen anzeigen lassen und 2.0.0-alpha.4 wählen, danach die Seite neu laden (in der HA-App ggf. Cache leeren).
- Keine Konfigurationsänderung nötig.
- «Diesen und alle folgenden» hängt von der Kalender-Integration ab. Bitte nach dem Update einmal an einem Test-Serientermin prüfen.

## 2.0.0-alpha.3

Basiert auf Familienplaner 1.17.0.

### Verbesserungen
- **Termin durch Antippen:** Eine freie Stelle in der Spalte einer Person (Woche) bzw. im Familienband öffnet «Neuer Termin» mit dieser Person und diesem Tag. Die Datumszelle links öffnet einen Familientermin an diesem Tag (das Familienband gibt es nur an Tagen mit Familientermin oder Feiertag). In der Tagesansicht wird zusätzlich die angetippte Uhrzeit übernommen (auf die halbe Stunde). Freie Stellen und das Familienband zeigen beim Darüberfahren mit der Maus einen leichten Farbton. Ohne beschreibbaren Kalender passiert nichts.
- **Terminbilder abschaltbar:** `kalenderbilder: false` in der Karten-Konfiguration schaltet automatische und eigene Terminbilder sowie «Bild zuweisen» am Termin ab. Personenfotos, Belohnungen und die gemeinsame Bilderliste bleiben.
- Winterzeitumstellung: Bei doppelt vorkommenden Uhrzeiten fragt das Formular nach dem gemeinten Zeitpunkt; bestehende Termine behalten ihren. Die Anzeigezeitzone steht im Formular.
- Termine über Mitternacht sind möglich; ganztägige Termine behalten ihre Dauer über die Zeitumstellung.
- Kalender zuverlässiger: Schlägt ein Abruf fehl, bleiben die zuletzt geladenen Termine sichtbar statt eines leeren Kalenders. Ein fehlerhafter Termin blockiert nicht mehr den ganzen Kalender. Ältere Antworten überschreiben keine neueren mehr.
- Während gespeichert wird, sind Blättern, Bilddialog und erneutes Absenden gesperrt. Vor dem Löschen werden die Rechte noch einmal geprüft.

### Fehlerbehebungen
- **Handy:** Im Bereich der Tage (Woche und Monat) lässt sich wieder senkrecht scrollen. Die Wischgeste blieb im Kalenderbereich hängen, statt die Seite zu bewegen.
- Ein neuer Termin für einen vergangenen Tag bekam die Uhrzeit von heute und das heutige Datum vorgeschlagen. Jetzt 9–10 Uhr an diesem Tag.
- Familientermine in der Wochenansicht waren je nach Tag höher als die Termine der Personen (das Familienband wurde auf die Höhe der Datumszelle gestreckt). Jetzt gleich hoch; die Spalten der Personen reichen weiterhin bis zum Zeilenende.
- Datum und Uhrzeit werden strikt geprüft; ungültige Eingaben werden nicht gespeichert.
- Wechsel in einen anderen Kalender braucht eine Bestätigung. Schlägt beim Verschieben das Löschen fehl, lässt es sich allein wiederholen, ohne den Termin doppelt anzulegen.

### Hinweise zum Update
- Pre-Release zum Testen. In HACS bei «Familienplaner Plus» Beta-Versionen anzeigen lassen und 2.0.0-alpha.3 wählen, danach die Seite neu laden (in der HA-App ggf. Cache leeren).
- Keine Konfigurationsänderung nötig. `kalenderbilder` ist optional, Standard `true`.

## 2.0.0-alpha.2

Basiert auf Familienplaner 1.17.0.

### Verbesserungen
- **Termine direkt im Planer anlegen:** Knopf «Termin» in der Kopfzeile. Titel, für wen (Familie oder Person), Kalender (falls mehrere beschreibbar), ganztägig oder mit Uhrzeit, Ort, Notiz.
- **Termine bearbeiten und löschen** im Termin-Dialog, Löschen mit Rückfrage. Verschieben zu einer anderen Person bzw. in einen anderen Kalender (neu anlegen + alt löschen, mit Hinweis).
- Bearbeiten wird nur angeboten, wenn der Kalender es in Home Assistant erlaubt (`supported_features`), sonst steht «kann hier nicht bearbeitet werden» im Dialog.
- Serientermine: Änderungen und Löschen betreffen nur den einen Termin, kein Verschieben.
- Deutsch und Englisch, helles und dunkles Design.
- Termin-Dialog kompakt: alle Personen in einer Zeile, Ort/Notiz einklappbar, «Speichern» immer sichtbar.
- **Kompakte Ansicht** mit `kompakt: true` in der Karten-Konfiguration: Termine einzeilig («15:00 Kino»), Abfall-Hinweis als kleines Schild unter dem Datum, flachere Kopfzeile (Wetter ohne Heute/Morgen-Details, kleinere Knöpfe). Ohne die Option bleibt das Original-Design.
- **Blättern mit Pfeilen** ‹ › neben «Heute».
- README: Abschnitt «Familienplaner Plus» mit den neuen Funktionen und der Installation (Deutsch und Englisch).

### Fehlerbehebungen
- **Handys:** Mit dem zusätzlichen Knopf «Termin» war die Kopfzeile auf ~412 px breiten Handys (Pixel 9/10a) zu breit, und die ganze Seite rutschte seitlich. Die Knöpfe zeigen dort jetzt nur ihr Symbol, das Wetter steht ohne Beschreibung.
- **Wischen am Touchscreen:** Der Browser brach die Geste oft ab, sodass nicht geblättert wurde. Außerdem verschluckte die Karte nach einem Wisch das nächste Tippen. Beides ist behoben (Browsertest mit echten Touch-Ereignissen).
- **Handys:** Die Kacheln unter dem Kalender (Notiz, Bald, Einkauf, Sterne) wurden in drei schmale Spalten gequetscht, wenn es Sterne, aber keine Ämtli gibt. Das war ein Fehler im Original. Jetzt stehen sie untereinander in voller Breite. «Essen planen» in der Datumsspalte erscheint auf Handys nur als Symbol statt umgebrochen als «Es-sen…».
- **Handys:** Die Kreise um die Initialen über den Kalendern wirkten oval, und bei grosser Android-Schrift ragte die Scheibe unten aus dem Ring. Ring und Scheibe kommen jetzt aus einem Element mit fester Lage, unabhängig von Schriftgrösse und Pixeldichte.
- **Handys:** Bei langem Datum («Donnerstag, 24. September») und zweistelliger Temperatur schob sich das Wetter über das Datum. Jetzt bricht das Datum um (Browsertest mit 33° und Vorhersage bei 360–1280 px).
- **Handys:** Mit den Pfeilen rutschte «‹ Heute ›» allein in eine eigene Zeile. Jetzt stehen Zeitraum und Blättern oben nebeneinander, Tag/Woche/Monat darunter in voller Breite.
- **Tagesansicht:** Überschnitten sich zwei Termine einer Person, wurden *alle* Termine dieser Person am Tag halb so schmal (Fehler im Original, auf Handys unlesbar: «Zah…»). Jetzt teilen sich nur die Termine den Platz, die sich wirklich überschneiden.
- **Handys:** Lange Wörter in schmalen Terminen («Projektwoche», «Nachtschicht») ragten über den Kasten hinaus und in den Nachbartermin. Jetzt werden sie getrennt.
- **Tagesansicht:** Bei kurzen Terminen (z. B. 30 Minuten) war die Uhrzeit angeschnitten. Jetzt stehen Titel und Uhrzeit in einer Zeile; ist der Termin dafür zu schmal, nur der Titel.
- **Termin-Dialog:** Heisst der Kalender wie die Person, steht dort nur noch der Name statt «Mama · Mama».
- **Kinderansicht (Handy):** «Belohnung wählen» unter dem Geschenk wurde am rechten Rand abgeschnitten (Fehler im Original). Jetzt rechtsbündig am Geschenk.
- **Essen im dunklen Design:** «✨ Woche füllen» war dunkel auf dunklem Grund kaum lesbar (Fehler im Original).

### Hinweise zum Update
- Vorabversion: In HACS bei «Familienplaner Plus» → «Erneut herunterladen» die Version `v2.0.0-alpha.2` wählen (ggf. «Beta-Versionen anzeigen» aktivieren). Danach in der Companion-App den Frontend-Cache zurücksetzen.
- Termine anlegen, bearbeiten und löschen geht nur in Kalendern, die das in Home Assistant erlauben (z. B. CalDAV, Local Calendar, Google). Dafür braucht der Benutzer Schreibrechte auf die Kalender-Entitäten.
- Die kompakte Ansicht ist optional: `kompakt: true` in der Karten-Konfiguration.

## 2.0.0-alpha.1

Basiert auf Familienplaner 1.17.0.

### Verbesserungen
- Fork-Fundament: Erweiterungen in `src/` werden mit der unveränderten Upstream-Karte zu `dist/familienplaner-plus.js` gebündelt.
- Vertragstest erkennt, wenn ein Upstream-Update von den Erweiterungen benötigte Methoden ändert.
- CI mit Build- und Lade-Tests, täglicher Upstream-Sync als PR, Release-Workflow.

### Hinweise zum Update
- HACS lädt jetzt `familienplaner-plus.js`. Der Karten-Typ bleibt `custom:familienplaner-card`, die Konfiguration bleibt gleich. Die Original-Karte nicht gleichzeitig installieren.
- Funktional noch identisch mit Familienplaner 1.17.0.
