# Ascheplatz – Fußball auf dem Bolzplatz
## Spielkonzept und technischer Entwicklungsplan · v0.2 · 29.12.2026

**Genre:** Offline-Arcade-Fußball für iOS und Android.  
**Ziel:** Sofort zugängliche, kurze Fußballspiele mit einer tiefen, fairen Langzeitentwicklung. Kein Konto, keine Werbung, keine Pflichtverbindung, keine Pay-to-win-Punkte.

### 1 · Eigenständige Identität

Ascheplatz ist ein Fußballspiel für jeden: Die Käfigkickerin, der kleine Nachwuchsspieler, der erfahrene Abwehrchef, die flinke Technikerin und der selbst gestaltete Straßenfußballer haben alle ihren Platz. Das Spiel verbindet einen unkomplizierten Mannschaftsmodus mit einem technisch anspruchsvolleren Duellmodus und einer Karriere vom Bolzplatz zur Meisterschaft.

Inspiration: schnelles, überzeichnetes Arcade-Spiel mit aufladbaren Spezialschüssen im Mannschaftsmodus und direkte Eins-gegen-eins-Duelle mit Täuschungen und Technik. Alle Figuren, Orte, Schussnamen, Animationen, Regeln, Menüs und Sounds werden eigenständig gestaltet; keine Übernahme bestehender kommerzieller Spielelemente.

Der visuelle Anspruch für die fertige App ist eine gut lesbare, stilisierte 3D-Kulisse mit urbaner Atmosphäre. Die 2D-Vogelperspektive der Version 0.2 dient dem frühen Test der Regeln und Steuerbarkeit; sie ist kein abschließender Grafikstandard.

### 2 · Spielarten und Regeln

| | 3+1 gegen 3+1 | 1 gegen 1 |
|---|---|---|
| Spieler | 3 Feldspieler und 1 Torwart pro Team | 1 Feldspieler pro Seite, kein Torwart |
| Tore | entsprechend größere Tore | kleine Minitore |
| Kern | Pässe, Laufwege, Raumaufteilung, Kraftschüsse und Zweikämpfe | Haken, Übersteiger, Tempofinten, Ballabschirmung |
| Sieg | Mehr Tore nach Ablauf; Unentschieden möglich | Mehr Tore; Stilzahl in Ergebnisübersicht |
| Abseits | Kein Abseits | Kein Abseits |
| Länge | 1 / 1,5 / 3 Minuten im Prototyp | ebenso; später optional erstes Team mit 3 oder 5 Toren |

In 3+1 steigt der POWER-Balken durch gelungenes Zusammenspiel und Ballgewinne. Ist er ausreichend gefüllt, kann ein länger gehaltener Schussknopf einen schnelleren Kraftschuss auslösen. Der Verbrauch und die gegnerische Abwehr machen ihn zu einer taktischen Entscheidung. In 1v1 gewähren Tricks in der Nähe eines Gegners ein kurzes Fenster, um vorbeizudribbeln; der Style-Balken und die Zahl erfolgreicher Tricks zeigen den Fortschritt. Tore bleiben entscheidend. In der finalen Version sind zusätzliche eigenständige Arkade-Momente geplant: präzise Banden-Kombinationen, kurzer Tempo-Boost nach sauberem Trick, besondere Schussanimationen, aber keine unfairen Zufallsentscheidungen.

### 3 · Platztypen und Spielgefühl

| Platz | Ball | Zweikampf | Finaler visueller Ausbau |
|---|---|---|---|
| Rasen | normale Rollreibung, Auslinie | kurze Erholung nach Grätsche | gestreifter Rasen, Linien, Baumrand |
| Halle | schnelle Rollbahn, Bande mit starkem Abprall | normale Erholung | Parkett, Sporthallenwände, Tribüne |
| Käfig | Bande/Zaun, etwas stärkerer Energieverlust | Enge als taktischer Vorteil (final) | Metallgitter, Asphalt, urbanes Umfeld |
| Asche | höhere Reibung, Auslinie | im Proto 2,6 Sekunden deutlich langsamer nach Grätsche statt 0,65 s auf Rasen | trockener Schotter, Staubwolke, leichte Schürfwunden als nichtgrafischer Spieleffekt |

Die Plätze besitzen im Prototyp dieselbe physische Feldfläche und differenzierte Ballreibung, Banden, Farben und Grätschen-Erholung. In der finalen 3D-Engine soll der Käfig tatsächlich kompakter und die Halle kürzer sein; die Formate erhalten jeweils eigene Tor- und Feldabmessungen. Die Regeln gelten konsequent auch für den Computer, sobald dessen Grätschen-KI ausgebaut ist. Der Prototyp abstrahiert Ausbälle als Ballbesitzwechsel; Einwurf/Eckball/Freistoß im regulären Spiel fehlen noch.

### 4 · Eingabe

- **Links:** analoger Touch-Stick mit Totzone. Alternativ WASD oder Pfeiltasten.
- **Einfach 3+1:** rechts Schuss/Grätsche, Pass/Spielerwechsel bzw. Rempeln bei engem Gegnerkontakt, Sprint. Die Aktionen passen sich an den Ballbesitz an.
- **Pro 3+1:** zusätzlicher rechter Trickknopf, der bei gegnerischem Ballbesitz zum Rempeln dient. Schuss aufladen, gezielt passen und über den Gegner täuschen.
- **Einfach 1v1:** Schuss/Grätsche, Trick/Rempeln (kontextuell auf dem Passknopf), Sprint.
- **Pro 1v1:** zusätzlicher Trickknopf und Haken als eigene Aktion.
- Tastatur: Leertaste Schuss/Grätsche, X Pass/Wechsel bzw. Haken/Rempeln, C Trick/Rempeln (Pro), Umschalt Sprint, P/Escape Pause.
- Pause im Hintergrund und Loslassen der Pointer-Tasten verhindern hängen gebliebene Eingaben. Querformat ist für längere Partien empfohlen; der Prototyp kann auch im Hochformat gespielt werden.
- Final: Empfindlichkeit, Linkshänder-Spiegelung, wählbares automatisches/manuelles Wechseln, Gamepad, Haptik und barrierearme Kontraste.

### 5 · Spieler, Team und Taktik

Der Spielereditor erlaubt Name, Altersgruppe (Kind/jugendlich/erwachsen), Erscheinung, Statur (schlank/durchschnittlich/kräftig), Haut-, Haar- und Trikotfarbe. Es gibt fünf Rollen: Allrounder, Techniker, Sprinter, Abwehrchef und Torjäger. Die Rolle kann die Startpunktverteilung vorgeben; jede Verteilung ist anpassbar.

Die fünf Fähigkeiten **Schnelligkeit, Schusskraft, Zweikampf, Übersicht und Tricks** starten bei 40. 50 zusätzliche Punkte werden frei auf die fünf Werte verteilt (0–25 Startpunkte je Wert). Training erhöht die einzelnen Attribute um einen Punkt pro bestandener Einheit, bis maximal 95. Schnelligkeit bestimmt das Tempo, Schusskraft die Schussgeschwindigkeit, Zweikampf die Reichweite der Grätsche/des Remplers und Ballgewinnchance, Übersicht die Passassistenz/Passgeschwindigkeit und Tricks deren wirksamen Abstand, Wirkung, kurze Schutzzeit und Erholungsdauer. Alte lokale Vierer-Spielstände behalten ihre bisherigen Werte inklusive Trainingsfortschritt; Tricks erhält zehn Startpunkte und null Trainingspunkte. Bisher erworbene Zweikampfpunkte werden nicht nachträglich umgebucht. Körperbau, Alter, Geschlecht oder Aussehen bestimmen nicht automatisch die Stärke.

Im Mannschaftsmodus wird die eigene Figur mit zwei Feldspielern und einem Torwart aus einem lokalen Kader kombiniert. Die Aufstellungen **1–2** und **2–1** und die drei Taktiken **Angriff**, **Ausgeglichen** und **Defensiv** verändern die Ausgangspositionen und Unterstützungsbewegungen. Die Prototyp-KI besitzt drei Schwierigkeitsstufen mit abgestuften Bewegungs- und Zweikampfparametern.

Für die endgültige Karriere: Ein eigener Kader von 6–10 individuell steigerbaren Spielern, Training pro ausgewählter Figur, Torwartattribute (Reflexe und Stellungsspiel), Ausdauer/kurze Regenerationsphasen, Gegnerprofile und Spielplan. Im Prototyp steigen die fünf Werte des eigenen erstellten Spielers; Mitspieler besitzen feste, ausgewogene Rollenwerte. Figurenwechsel und weitere Teamprofile sind geplant.

### 6 · Trainingszentrum

| Übung | Ziel im Prototyp | Verbesserung |
|---|---|---|
| Slalom | fünf Hütchen mit Ball in Reihenfolge, 40 s | Schnelligkeit |
| Elfmeterschießen | drei Treffer gegen Torwart, 60 s | Schusskraft |
| Torschuss | drei Treffer aus dem Lauf, 55 s | Schusskraft |
| Tricks üben | drei Täuschungen im Nahbereich des Gegners, 45 s | Tricks |
| Balleroberung | zwei Grätschen und zwei Rempler abwechselnd gegen einen beweglichen Gegner, 55 s | Zweikampf |
| Freistoß | zwei Treffer mit Gegnerwand, 55 s | Übersicht |

**Balleroberung:** Die Übung startet mit gegnerischem Ballbesitz. Die jeweils geforderte Aktion wird angezeigt. Bei Grätschen (Leertaste) ist die Reichweite größer, es folgt eine Erholungszeit. Rempeln (X) setzt engen Kontakt voraus, hat eine kurze Aktionssperre, aber keinen Grätschen-Malus. Ein sichtbarer Kreis markiert im Training den gültigen Abstand. Verfehlte oder falsche Aktionen zählen nicht; nach erfolgreichem Ballgewinn beginnt die nächste Aufgabe. Vier richtige Eroberungen bringen +1 Zweikampf. Auf Asche bleibt der Schleifmalus für Grätschen in Spielen bestehen; ein Rempler verursacht ihn nicht.

Übungserfolg wird lokal gespeichert. Fehlversuche oder Zeitablauf bringen keinen Punkt. Keine Ausrüstung mit versteckten Stärkeboni verkaufen. Im nächsten Ausbau kommen Medaillen, Bestzeiten und zunehmend anspruchsvolle Aufgaben hinzu: schwacher Fuß, präzise Pässe, variable Torzonen, Torwarttraining und Freistöße mit eigener Schusskurve. Der Prototyp verwendet einen gemeinsamen flachen Ballphysik-Kern; Freistoß und Schuss erhalten noch keine 3D-Flugbahn.

### 7 · Karriere

Start in Liga 3 **Bolzplatz**. Aufstieg in Liga 2 **Stadtliga**, anschließend Liga 1 **Ascheplatz-Elite**. In jeder Liga vier Teams, Hin- und Rückrunde mit sechs Spieltagen im Prototyp; 3 Punkte für Sieg, 1 für Remis, 0 für Niederlage. Sortierung nach Punkten, Tordifferenz, erzielten Toren, anschließend stabile Teamreihenfolge. Der erste steigt auf, der letzte ab, sofern eine Liga darüber bzw. darunter existiert. Eine Meisterschaft der höchsten Liga wird gezählt. Der Rest des Spieltags wird offline simuliert.

Zieldesign: 8–10 fiktive Teams je Liga, steigende Gegnerqualität, Teamtraining, saisonübergreifende Entwicklung, Pokal, Statistiken, Revanche-Freundschaftsspiele gegen freigeschaltete Gegner. Kein Kauf von Spielstärke. Beendigter Spieltag wird nur einmal verbucht; Abbruch gibt kein Ergebnis. Offline-Sicherung und Backup-Import folgen.

### 8 · Monetarisierung, Preis und Kaufgrenze

Einmaliger Vollversionskauf für **1,99 €** (gewünschter Zielpreis; kein Abo). Vorschlag für die eigentliche App:
- Immer gratis: 3+1 auf Rasen, alle drei KI-Schwierigkeiten, beide Steuerungen, Basis-Spielereditor, keine zeitliche oder zahlenmäßige Begrenzung.
- Unbegrenztes erstes Training (z. B. Slalom) und je ein Probespiel auf den drei übrigen Platztypen bzw. im 1v1; ein beispielhafter Ligaspieltag zum Kennenlernen. Probespiel-Zähler lokal persistent.
- Vollversion: beliebig alle Plätze und Modi, sämtliche Übungen und Karriere, erweiterte Figurenoptionen. Einmaliger Kauf, kein Verbrauchsgut.
- Kauf und Wiederherstellung später über die nativen App-Store-/Play-Store-Mechanismen. Vorschlag Produkt-ID: `de.ascheplatz.app.vollversion`. Ein nativer Kaufadapter ersetzt die Demo, hält das lokale Entitlement für Offline-Nutzung und bietet Wiederherstellung, Fehlerbehandlung und Store-Sandbox-Tests. Preis in der veröffentlichten App aus dem Store abrufen und darstellen.
- Für eine auch an Kinder gerichtete App: keine aufdringlichen Kaufaufforderungen, dezenter Elternbereich zum Ausblenden der Kaufoption, keine Tracking- oder Werbe-SDKs. Tatsächliche Store-, Datenschutz- und Altersfreigaben vor Veröffentlichung prüfen.

**Prototyp:** Keine Zahlungsintegration; alle Premiumfunktionen sind als unbegrenzte Vorschau spielbar. Die Demo-Schalter simulieren Besitz und Rücksetzung, ohne Geld, Store-Anfragen oder echte Sperren. Kein realer Kauf ist möglich.

### 9 · Freunde spielen ohne eigenen Server

**Empfohlene Reihenfolge:**
1. **Same-device**: Zwei Gamepads an einem Telefon/Tablet, oder lokaler Zwei-Spieler-Modus auf einem Tablet. Keine Netzverbindung. Perfekt für 1v1. UI mit unabhängigen Eingaben je Team.
2. **Lokales WLAN**: Ein Gerät hostet die Partie; zweites Gerät findet den Host im selben Netz oder verbindet sich über einen eingeblendeten QR-Code mit Adresse und einmaligem Sitzungs-Token. Die Simulation läuft autoritativ auf dem Host; Gäste senden Eingaben, Host sendet Spielzustand und Ergebnis. Keine zentrale Benutzerregistrierung. Netzwerkwechsel, Verbindungsabbruch und Latenztests berücksichtigen; lokale Netzwerkberechtigungen bzw. Plattformfunktionen müssen technisch und datenschutzseitig geprüft werden.
3. **Internet-P2P (später)**: WebRTC kann direkte Verbindungen nutzen. Über verschiedene Netzwerke hinweg sind Verbindungsaufbau und manche NAT-Konstellationen ohne Signalisierung/Relay nicht verlässlich. Kein Versprechen eines universellen Online-Modus ohne Infrastruktur. QR-Signalisierung oder gemeinsames WLAN sind dagegen als lokale Varianten realistisch.

Der Prototyp ist aktuell Einzelspieler. Multiplayer ist ein separates Entwicklungspaket und erhält erst nach erfolgreicher Synchronisations- und Latenzprüfung eine Freigabe.

### 10 · Architektur und Wiederverwendung von KickMind

Analyse des Repositorys `simaehlmann-cloud/KickMind`, Branch `main`, insbesondere README und Anfang von `www/js/spiel.js`:
- Cordova, lokale Spielstandslogik, Three.js/Stadion (`buehne.js`), Figuren/Modelle, Touch-Pointer-Logik, Ball, Reibung und Bande, Schwierigkeitsprofile, KI und Testskripte sind bereits vorhanden.
- `spiel.js` kennt 4+1 auf dem größeren Feld und 3+1 bei Bande/Käfig/Halle; Pro-Tasten für Sprint, Trick, Pass, Schuss und Tastatur. 1v1 ohne Torwart, neue Spezialregeln und Career-Progression benötigen eine eigene Integration.
- Die fertige Ascheplatz-App soll als eigenes Projekt mit eigener App-ID, Branding, Daten und Store-Produkt geführt werden, nicht als Update oder Überschreiben von KickMind.
- Der Prototyp benutzt ein eigenes leichtes Canvas-/JavaScript-Regelmodell und keine importierten KickMind-3D-Modelle. Er ist bewusst unabhängig und benötigt keine Netzwerkressourcen. Genau die bewährten Konzepte (Pointer Capture, kontextuelle Aktionen, Ballbesitz/Tricks/Bande, KI-Stufen, Offline-Speicherung, feste Zeitschritte) werden wieder aufgegriffen.

Zielstruktur für den nächsten Entwicklungsschritt:
```
www/
  index.html
  css/
  js/core/         Eingaben, feste Simulation, RNG, Daten
  js/match/        Regeln, Ball, Kollision, KI, Training
  js/render/       Three.js Szene, Kamera, Figuren, Effekte
  js/progression/  Team, Spielerentwicklung, Liga, Save-Migration
  js/platform/     Store-Kauf, Speicher, lokales Netzwerk
tests/             Simulation, Browser, Geräte-Smoke
```
Simulation von Rendering und Eingabe trennen, gemeinsames Ereignissystem bei Toren/Tricks/Fouls; deterministische Zufallszahlen für Regressionstests und möglichen Multiplayer, Versionierung und Migration von Speicherständen; Modelle und Texturen nur aus eigenen bzw. autorisierten Quellen. App startet und spielt vollständig offline, der einmalige Store-Kauf erfordert die dafür vorgesehene Verbindung.

### 11 · Qualitätssicherung und Abnahmekriterien

| Phase | Freigabekriterium |
|---|---|
| 0.1–0.2 Regeln | beide Spielformate, alle Plätze, 3 KI-Stufen, 6 Trainingsarten, fünf Fähigkeiten, Karriere und Demo-Speicher laufen in Simulationstests |
| 0.2 3D-Integration | 1v1 und 3+1 mit sauberer Kamera, echten unterschiedlichen Feldmaßen, stabiler Ballphysik und klaren Figurenanimationen; kein Durchschießen an Pfosten/Wänden |
| 0.3 Steuerung/Spielgefühl | 320/360/390/768 px, Portrait/Landscape; echtes Multitouch auch bei Sprint + Schuss + Stick; Pause, Fokusverlust, Zurück, Systemunterbrechung; Performance, Batterie, Frame-Pacing |
| 0.4 Karriere und Kauf | Kadertraining, Speicher-Migration, Ausfall/Import, echte native Kaufprüfung, Wiederherstellung, Kaufabbruch, Offline-Freischaltung, Probespiel-Limits |
| 0.5 Freundschaft lokal | Same-device-Gamepads; optional WLAN-Host/Gast; Paketverlust, Synchronisation, Wiederverbindung, Abbruch, keine doppelte Wertung |
| 1.0 Veröffentlichung | Geräteprüfung auf iOS/Android, Tests im Zugmodus/Flugmodus, Store-Sandbox, Datenschutzprüfung, Altersfreigabe, App-Metadaten und Beta-Feedback |

**Ergebnis der heutigen Tests:** 181 Assertions in `engine-test.cjs`; 24 Kombinationen aus Format, Feld und KI-Stärke je 30 Sekunden bei 60 Simulationsschritten/s, Spielergrenzen, Ballbesitz/Positionen, Tore beider Richtungen, Minitorauslinie, Banden, Asche-Erholung, Trainingsbelohnung ohne Doppelvergabe, Auf-/Abstieg, lokale Daten, Demo-Freischaltung, Schuss, Pass, Trick, Grätschen/Rempeln inklusive Fehlversuchen und Aktionsreihenfolge, getrennte Trainingsbelohnungen, Spielstandmigration, Pause und Abpfiff. Der Canvas wurde mit einer echten Canvas-Bibliothek gerendert. Das Browser-Testskript `test.cjs` ist vorhanden, konnte aber mangels ausführbarer Chromium-Installation in der verwendeten Entwicklungsumgebung nicht durchgeführt werden. Es handelt sich nicht um eine Geräte- oder Store-Freigabe.

**Bekannte Einschränkungen:** grafisch 2D mit vereinfachten Figuren, keine vollständigen Fußballregeln, keine echte 3D-Integration, vereinfachte KI und physische Feldgröße, nur eigener Spieler trainierbar, keine Sounds, kein Multiplayer und keine echten Zahlungen, ungetestete native Touch-/WebView-Kompatibilität. Die Anwendung ist lokal im Browser ausführbar; in manchen Browsern ist localStorage bei direkt geöffneten Dateien eingeschränkt (dann bleibt der Fortschritt nur während der Sitzung).

### 12 · Prototyp starten

`Ascheplatz.html` auf dem Rechner lokal ablegen und im Browser öffnen; keine Installation und kein Server sind nötig. Alternativ per lokalem Entwicklungsserver ausführen (`python3 -m http.server 8765`, danach im Browser den Pfad zur HTML-Datei öffnen). Als native App folgt später die Cordova-Verpackung. Die Browser-Datei ist noch keine APK/IPA und lädt keine externen Ressourcen.

### Entwicklungsstand 0.4.0 — Arcade-Update

Power steigt erst bei angekommenem Pass, zusätzlich bei einem gelungenen Bandenpass (Pro, Stick vertikal zur Bande + Pass). Acht unterschiedliche Aktionsposen, kurze Torballspur, Kamerafahrten und instanzierte Zuschauer. Schwierige KI grätscht, die Asche bremst beide Seiten gleich. Zentral getroffene Torwarte können Kraftschüsse abwehren. Es handelt sich noch um stilisierte prozedurale Figuren, nicht um vollständige Motion-Capture-Animationen oder ein komplettes Replay-System.

### Entwicklungsstand 0.5.0 — Team-Training

Die eigene Figur und alle drei aktiven Kaderspieler sind einzeln trainierbar. Attributpunkte (maximal 95) bleiben dem Kaderspieler bei einem Wechsel erhalten. Eigene Bestzeiten und Medaillen (Gold bis 45 %, Silber bis 75 %, sonst Bronze der verfügbaren Übungszeit) werden pro Spieler und Übung lokal gespeichert. Die Kaderwerte beeinflussen echte Ligaspiele; Torwart-Übersicht verbessert Abspielgeschwindigkeit und Zweikampf erhöht Ballfangreichweite leicht. Spezialisiertes Torwarttraining ist weiterhin geplant.

### Entwicklungsstand 0.6.0 — Dimensionen und Ballflug

Vier unterschiedliche physische Spielflächen (Rasen 870×488, Asche 830×458, Halle 750×418, Käfig 660×368 normierte Spieleinheiten), proportional kleinere Tore in kompakten Arenen. Training bleibt auf Referenzgröße. Schüsse besitzen eine vertikale Geschwindigkeitskomponente und Schwerkraft; die Bodenrestitution unterscheidet sich nach Platz. Pro-Steuerung ermöglicht dosierten Effet beim geladenen Schuss. Der Treffer wird am exakten Durchgang der Torlinie auf Höhe und seitliche Position geprüft. Pfosten und Querlatte können abwehren. Kein vollständiges physikalisches rigid-body-System; Spieler- und Ballkontakte bleiben bewusst vereinfachte Arcade-Kollisionen.
