# Technikvergleich mit Godot 4

Für den Vergleich dient ein ungestörter Schuss mit mehreren Aufsetzern in sieben Kombinationen aus Belag, Wetter und Drall. Käfig, Rasen und Asche sind jeweils trocken und nass enthalten, die Halle trocken. Tor und Keeper sind Platzhalter ohne Kollision. Die App verwendet Three.js und lädt keine Testdaten.

1. Im Hauptverzeichnis prüft `node prototype/reference.cjs` die 420 Positionen mit den Funktionen aus dem laufenden Spiel. Nach einer bewussten Änderung der Flugphysik lässt sich die Referenz mit `node prototype/reference.cjs --write` erneuern.
2. `godot --headless --path prototype/godot` berechnet die Bahnen unabhängig in GDScript mit 60 Schritten pro Sekunde neu. Ab 0,1 Spielfeldeinheiten maximaler Abweichung liefert der Prozess Fehlercode 1. Ohne `--headless` folgt die Kamera dem Ball.
3. Der Wert beschreibt nur die numerische Übereinstimmung. Für einen Wechsel fehlen Messungen von Bildzeiten und Eingabeverzögerungen bei identischen Modellen und Effekten auf demselben Mobilgerät.
