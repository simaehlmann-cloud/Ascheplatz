# Grafik aus Blender

Blender läuft als Python-Paket: `python3 -m venv v && v/bin/pip install bpy==5.3.1`. Zwischenstände liegen in `/tmp/bl`.

- `export.cjs`: stellt Szenen im echten Spiel (Server auf Port 8765) und schreibt sie als JSON nach `/tmp/bl`.
- `key.py <team|keepers|duel> <png> <breite> <höhe> <samples>`: rendert daraus die Vorschaubilder.
- `grit.py <ash|grass|cage> <png> <größe> <samples>`: nahtlose Bodenkachel.
- `houses.py <png> <breite> <samples> <eve|tag>`: Häuserzeile, 60 × 13 m.
- `tree.py <js>`: Baummodelle für `www/js/kiez-models.js`.
- `street.py <ordner> <px je m> <samples> <zone 0-2> [namen]`: Ladenfronten der Kiez-Straße und Vereinsheim (`club0` bis `club4`).
- `stage.py <team|duel|berlin> <png> <breite> <höhe> <samples>`: Startbild und Menü-Hintergrund.
- `pack.py`: packt beides nach `www/js/street-pictures.js` und `www/berlin.webp`.

Böden und Häuser stehen als WebP in `www/js/kiez-pictures.js`.

## Spielfigur

Zusätzlich nötig: `v/bin/pip install scikit-image scipy pillow`. Alles ist eigene Arbeit, keine fremden Modelle oder Bewegungen.

1. `figur.py <hi.npz> .0025`: formt den Körper aus Abstandsfeldern.
2. `figur_teile.py <teile-ordner>`: Frisuren, Mützen, Schmuck, Handschuhe und Binde.
3. `lauf.py <run.json>`: berechnet Trab und Sprint.
4. `figur_bau.py <hi.npz> <ordner> 1024 <teile-ordner>`: zwei Detailstufen, Gelenkgewichte, Normalen- und Farbmaske.
5. `figur_js.py <ordner> ../www/js/street-figur.js`: packt alles für das Spiel. Gezeichnet wird in `www/js/street-body.js`.

`export.cjs` malt die Farben der Figur in eine Textur, damit `key.py` sie rendern kann. Die drei Bilder werden zu `www/modus-3plus1.webp` (team), `modus-1plus1.webp` (keepers) und `modus-1gegen1.webp` (duel).
