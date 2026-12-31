# Technikvergleich mit Godot 4

Erste gemeinsame Messgröße ist die Flugbahn eines ungestörten Schusses inklusive Aufsetzern im trockenen Käfig. Die Szene verwendet einfache Platzhalter. Tor und Torwart haben keine Kollision. Die App bleibt unverändert auf Three.js und lädt keine Dateien aus diesem Ordner.

Im Hauptverzeichnis prüft `node prototype/reference.cjs` die 60 Positionen in `trajectory.json` mit den Funktionen aus dem laufenden Spiel. Nach einer bewussten Änderung der Flugphysik lässt sich die Referenz mit `node prototype/reference.cjs --write` erneuern.

`godot --headless --path prototype/godot` berechnet die Bahn in GDScript mit 60 Schritten pro Sekunde neu. Ab 0,1 Spielfeldeinheiten maximaler Abweichung liefert der Prozess Fehlercode 1. Ohne `--headless` folgt die Kamera dem Ball in einer Schleife.

Diese Probe erfasst noch keine Bildraten oder Eingabeverzögerungen. Für eine Entscheidung über einen Wechsel fehlen identische Spielermodelle, Animationen, Beleuchtung und Touch-Eingaben in beiden Laufzeiten sowie Messungen auf demselben Mobilgerät.
