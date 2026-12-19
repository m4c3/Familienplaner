# Changelog – Familienplaner Plus

Änderungen dieses Forks. Änderungen der Original-Karte stehen in den Commits von
[Waechti/Familienplaner](https://github.com/Waechti/Familienplaner/commits/main).

## Unreleased

- Handy: Im Bereich der Tage (Woche und Monat) lässt sich wieder senkrecht scrollen. Die Wischgeste blieb im Kalenderbereich hängen, statt die Seite zu bewegen.

- Kalendercache gegen veraltete parallele Antworten abgesichert. Fehlgeschlagene Abrufe behalten vorhandene Termine als Rückfall, statt einen leeren Kalender zu cachen. Einzelne fehlerhafte Termine blockieren nicht mehr den gesamten Abruf.
- Bildzuordnungen pro Renderdurchlauf nur einmal sortieren; doppelte beobachtete Entitäten entfernen.

- Globaler Schalter `kalenderbilder: false` für Terminbilder und Bildzuweisung, ohne Personenfotos oder Belohnungen abzuschalten.
- Doppelte Dialog-Absicherung vereinfacht; Navigation und Bilddialog während Schreibvorgängen gesperrt; Löschrechte unmittelbar vor dem Löschen erneut geprüft.

- Doppelte Uhrzeiten bei der Winterzeitumstellung erfordern eine eindeutige Offset-Auswahl; bestehende Termine behalten ihren Offset. Die lokale Anzeigezeitzone wird im Formular genannt.

- Kalenderdatum und Uhrzeit strikt validieren, Termine über Mitternacht zulassen, ganztägige Dauer bei Zeitumstellung erhalten.
- Kalenderwechsel bestätigen, laufende Schreibvorgänge absichern und fehlgeschlagene Löschung separat wiederholen.
- Upstream-Sync nach fehlgeschlagener PR-Erstellung wieder aufnehmen.

### Verbesserungen
- **Termin durch Antippen:** Eine freie Stelle in der Spalte einer Person (Woche) bzw. im Familienband öffnet «Neuer Termin» mit dieser Person und diesem Tag. Die Datumszelle links öffnet einen Familientermin an diesem Tag (das Familienband gibt es nur an Tagen mit Familientermin oder Feiertag). In der Tagesansicht wird zusätzlich die angetippte Uhrzeit übernommen (auf die halbe Stunde). Freie Stellen und das Familienband zeigen beim Darüberfahren mit der Maus einen leichten Farbton. Ohne beschreibbaren Kalender passiert nichts.

### Fehlerbehebungen
- Ein neuer Termin für einen vergangenen Tag bekam die Uhrzeit von heute und das heutige Datum vorgeschlagen. Jetzt 9–10 Uhr an diesem Tag.
- Familientermine in der Wochenansicht waren je nach Tag höher als die Termine der Personen (das Familienband wurde auf die Höhe der Datumszelle gestreckt). Jetzt gleich hoch; die Spalten der Personen reichen weiterhin bis zum Zeilenende.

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
