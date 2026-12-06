# Changelog – Familienplaner Plus

Änderungen dieses Forks. Änderungen der Original-Karte stehen in den Commits von
[Waechti/Familienplaner](https://github.com/Waechti/Familienplaner/commits/main).

## Unreleased

## 2.0.0-alpha.1

Basiert auf Familienplaner 1.17.0.

### Verbesserungen
- Fork-Fundament: Erweiterungen in `src/` werden mit der unveränderten Upstream-Karte zu `dist/familienplaner-plus.js` gebündelt.
- Vertragstest erkennt, wenn ein Upstream-Update von den Erweiterungen benötigte Methoden ändert.
- CI mit Build- und Lade-Tests, täglicher Upstream-Sync als PR, Release-Workflow.

### Hinweise zum Update
- HACS lädt jetzt `familienplaner-plus.js`. Der Karten-Typ bleibt `custom:familienplaner-card`, die Konfiguration bleibt gleich. Die Original-Karte nicht gleichzeitig installieren.
- Funktional noch identisch mit Familienplaner 1.17.0.
