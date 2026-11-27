# Wunschzettel 🎁

Eine kleine, deutschsprachige Web-App für gemeinsam verwaltete Wunschzettel. Wünsche werden in SQLite gespeichert; Änderungen erscheinen bei allen geöffneten Listen automatisch (Abfrage alle fünf Sekunden).

## Lokal starten

Voraussetzung: Node.js 20 oder neuer.

```bash
npm install
npm start
```

Öffne anschließend <http://localhost:3000>. Die SQLite-Datenbank wird standardmäßig unter `data/wunschzettel.sqlite` angelegt. Mit `DATA_DIR` lässt sich ein anderer Speicherort festlegen.

## So funktioniert es

1. Auf der Startseite einen Wunschzettel erstellen.
2. Den **Link zum Teilen** an Familie und Freunde weitergeben.
3. Den **privaten Verwaltungslink** aufbewahren. Über ihn lassen sich Wünsche hinzufügen/entfernen und versehentliche Übernahmen zurücksetzen.
4. Gäste können offene Wünsche übernehmen. Ein Wunsch wird in der Datenbank atomar als übernommen markiert, sodass zwei gleichzeitige Klicks keine doppelte Zusage erzeugen.

Es gibt keine Benutzerkonten. Die Links sind zufällig und schwer zu erraten, aber jeder, der einen Link erhält, kann ihn weitergeben. Der Verwaltungslink ist ein Geheimnis und sollte nicht öffentlich geteilt werden. Die App speichert keine Namen der Personen, die Wünsche übernehmen.

## Deployment mit dauerhaftem SQLite-Speicher

Die App benötigt einen **Node.js-Host mit persistentem Datenträger**. Das Dockerfile verwendet `/data` als Datenbankverzeichnis. Beim Hoster muss ein persistentes Volume unter `/data` eingebunden sein; ohne dieses Volume können Daten bei einem Neustart oder Redeploy verloren gehen. Ein Container allein oder GitHub Pages stellt keine persistente Datenbank bereit.

Der Betrieb kann abhängig vom gewählten Anbieter kostenpflichtig sein; kostenlose Tarife und deren Speicherregeln ändern sich. Vor öffentlichem Einsatz bitte den aktuellen Tarif des Hosters prüfen. GitHub enthält den Quellcode, betreibt die App aber nicht.

## Wichtige Hinweise

- Vor einem öffentlichen Einsatz HTTPS aktivieren und regelmäßige Backups des SQLite-Dateispeichers einrichten.
- Für mehrere App-Instanzen oder sehr hohe Verfügbarkeit eine serverbasierte Datenbank statt lokaler SQLite-Datei verwenden.
- Es wird absichtlich kein Nutzertracking eingesetzt.
