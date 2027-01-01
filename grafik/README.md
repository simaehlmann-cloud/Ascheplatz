# Grafik aus Blender

Blender läuft als Python-Paket: `python3 -m venv v && v/bin/pip install bpy==5.3.1`. Zwischenstände liegen in `/tmp/bl`.

- `export.cjs`: stellt Szenen im echten Spiel (Server auf Port 8765) und schreibt sie als JSON nach `/tmp/bl`.
- `key.py <team|keepers|duel> <png> <breite> <höhe> <samples>`: rendert daraus die Vorschaubilder.
- `grit.py <ash|grass|cage> <png> <größe> <samples>`: nahtlose Bodenkachel.
- `houses.py <png> <breite> <samples> <eve|tag>`: Häuserzeile, 60 × 13 m.
- `tree.py <js>`: Baummodelle für `www/js/kiez-models.js`.

Böden und Häuser stehen als WebP in `www/js/kiez-pictures.js`.
