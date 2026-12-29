# Ascheplatz – Fußball auf dem Bolzplatz
**Entwicklungsstand 0.7.0 · eigenständige Offline-Arcade-App für iOS und Android**

Ein eigenständiges Spiel von Wisdompeak Apps, inspiriert von schnellen Arcade-Matches und Straßenfußball. KickMind bleibt unverändert. Der Spielkern der Version 0.2 wurde übernommen, der Renderer auf Three.js/WebGL erweitert (eigene stilisierte Figuren, animierte Läufe, Grätschen, Torjubel, Kamerafahrten, Kraftschuss-Spur, vier Arenen). Automatischer 2D-Fallback für WebGL-Probleme. Originale kurze, lokal erzeugte Soundeffekte; keine Musik oder externen Assets.

## Neu in 0.7.0
- „Sofort spielen“ startet die aktuelle Partie direkt vom Titelbild. Die Pause enthält die Steuerungshilfe.
- Die KI bewertet Passwege, läuft freien Bällen entgegen und berücksichtigt beim Torwart die Flugrichtung. Mitspieler bieten einen offensiven Laufweg und eine Anspielstation für Rückpässe an.
- Gelenke für Knie und Ellenbogen, deutlichere Figurenvarianten und eigener Schatten für die Ballhöhe. Auf dem Startbild ist eine separate, eigens erstellte Illustration zu sehen.
- Freistöße und Elfmeter bleiben am Schusspunkt. Mit oben/unten zielen und mit der Leertaste oder dem Schussknopf schießen. Geblockte Bälle kehren zum Schusspunkt zurück.
- Ballverlust bricht den geladenen Schuss ab. Im Pausenmenü ruht die Render-Schleife.
- Für den Web-Test die Dateien aus www statisch ausliefern und den nativen Script-Tag für cordova.js aus der Browserkopie weglassen. Spielstände sind je Browser und Adresse getrennt.

## Neu in 0.6.0 · Ballphysik und Spielfeldgrößen
- Vier echte Spielfeldgrößen (Rasen 870 × 488 Spieleinheiten, Asche 830 × 458, Halle 750 × 418, Käfig 660 × 368). Training bleibt auf dem bekannten Referenzfeld.
- Flugbahn mit Schwerkraft, bodenabhängigen Aufsetzern, bodennaher Ballannahme sowie Pfosten- und Lattenabprall. Hohe Schüsse über das Tor zählen nicht.
- Schuss kurz antippen für einen Flachschuss, länger halten für einen Spannstoß. Pro-Steuerung: Stick beim Aufladen seitlich (vertikal zur Angriffsrichtung) halten für Effet. Kraftschuss bleibt eigener Schuss bei genügend Power.
- Sichtbarer Ladefortschritt am Schussknopf und größere Querformat-Aktionsknöpfe; echte Browserprüfung misst die vollständige Beschriftung.
- 229 Engine-Assertions und 89 Szenegraph-Draws.
 
## Neu in 0.5.1 · Team-Training und Grafikabgleich
- Nach Sichtkontrolle der echten WebGL-Screenshots: korrigierte sRGB-Farbverwaltung, reduziertes Licht und Belichtung, größere Figuren, sichtbare Team-Ringe und eine näher am Spielfeld liegende Kamera. Neue Screenshots auch für Training und Handy-Querformat.
- Trainiere eigene Figur oder drei ausgewählte Kaderspieler inklusive Torwart; separate Werte und Fortschritte wirken direkt in Freundschaftsspielen und Karriere.
- Lokale Bestzeiten und Bronze-/Silber-/Gold-Medaillen pro Übung und Figur, keine Belohnung für Fehlversuche. Bestehende Spielstände werden ergänzt.

## Neu in 0.4.0 · Arcade-Update
- Power für angekommene Pässe statt für bloße Passversuche. Im Pro-Modus in Halle/Käfig Stick zur Bande halten und passen: gelungener Bandenpass bringt zusätzliche Power.
- Schuss-, Kraftschuss-, Pass-, Trick-, Grätsch-, Rempel- und Paradeposen; Torballspur mit Kamerafahrt und Torjubel (keine vollständige Replay-Aufzeichnung).
- Schwierige KI versucht Grätschen und erhält auf Asche denselben Tempo-Malus. Kraftschüsse können bei einem zentralen Torwartkontakt abgewehrt werden.
- Stilisierte, instanzierte Zuschauer, Gesicht und Trikotdetails; alle Änderungen ohne externe Ressourcen.
- 229 Engine-Prüfungen, 89 Szenegraph-Draws. Testziel: echte Browser- und Android-Buildprüfung.
 
## Spielen
```sh
node tests/serve.cjs
# http://127.0.0.1:8765 im Browser öffnen
```
Touch: Stick, Sprint, Pass/Wechsel, Schuss/Grätsche; Pro: zusätzlicher Trick-/Rempelknopf.
Tastatur: WASD/Pfeile, Leertaste, X, C, Shift, P/Escape. Querformat empfohlen.
DE/EN direkt im Hauptmenü. Die Browserfassung bietet unbegrenzte Tests und eine reine Demo-Freischaltung ohne Geld. Die App lädt keine Internet-Ressourcen.

## Native Entwicklung
```sh
npm install
npx cordova platform add android@15.0.0
npx cordova build android --debug
# auf einem Mac mit Xcode:
npx cordova platform add ios
npx cordova build ios
```
App-ID: `de.ascheplatz.app` (vor Store-Anlage bestätigen). Produkt: `de.ascheplatz.app.vollversion`, nicht verbrauchbar, Zielpreis 1,99 €. Native Freischaltung bleibt von Browser-Demo getrennt. Gratis: dauerhaft 3+1 auf Rasen in allen Schwierigkeitsstufen, Slalom; je andere Spielart/Platz-Kombination, Übung und Karriere eine Proberunde. Store-Preisabfrage, Wiederherstellung und Pending-Handling sind im Adapter vorbereitet; kein tatsächlicher Kauf oder Store-Test in diesem Entwicklungsstand.

Die GitHub-Prüfkette testet Engine, Szenegraph, Struktur und Browser und versucht danach einen Android-Debug-Build. APK nur verfügbar, wenn der Workflow erfolgreich ist. iOS setzt macOS/Xcode und später Signierung voraus. Kein Store-Upload.

## Qualitätssicherung
```sh
npm test
npx playwright install chromium
node tests/serve.cjs
# zweites Terminal:
npm run test:browser
```
243 Engine-Assertions einschließlich Spielstandmigration, sechs Trainingsübungen, fünf Attributen, lokaler Liga, Kaufgrenze, Torsequenz und aller 24 Spielart-/Arena-/KI-Kombinationen. Renderer-Smoke-Test verwendet echte Three.js-Szenegraphen und einen gemockten WebGL-Renderer (keine GPU-Verifikation). Browser- und Android-Debug-Build für 0.3.0 erfolgreich; 0.7.0 wird erneut in GitHub Actions geprüft. Reale Geräte- und Store-Sandboxprüfung stehen aus.

## Dateien
- `www/js/app.js` – Regelmodell, Menüs, Eingabe, KI und Fortschritt
- `www/js/arena3d.js` – animierte 3D-Arenen und Figuren, Ballspur, Kamera
- `www/js/i18n.js` – DE/EN (Startbildschirm, Menüs, Spielmeldungen)
- `www/js/platform.js` – native Store-Anbindung und lokaler Backup-Adapter
- `www/js/legal.js` – deutsche/englische Rechtstext-Entwürfe auf Basis von KickMind
- `www/js/sfx.js` – optionale Original-Soundeffekte
- `www/vendor/` – lokal gebündeltes Three.js r149 mit MIT-Lizenz
- `SPIELKONZEPT.md` – Produktkonzept inkl. Arcade, Ausbau und Mehrspieler-Idee

## Vor Veröffentlichung
Rechtstexte sind Entwürfe. Bestätigung des Betreibers und Vervollständigung der gesetzlich erforderlichen Angaben, Geräte-/GPU-/Multitouch-Tests, vollständige visuelle Politur, native Kauf- & Wiederherstellungstests, Speicherbackup/Crash-Recovery, App-Store-Signierung, endgültige Lizenz- und Datenschutzprüfung. Lokales Multiplayer-Spiel bleibt geplant; derzeit Einzelspieler. Keine Nutzerkonten, Werbung oder Tracking. Noch kein fertiges Store-Produkt.
