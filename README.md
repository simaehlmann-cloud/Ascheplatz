# Ascheplatz – Fußball auf dem Bolzplatz
**Entwicklungsstand 0.99.4 · eigenständige Arcade-App für iOS und Android**

Ascheplatz ist ein eigenständiges Spiel von Wisdompeak Apps. Die Regeln, das Training, die Liga und die lokalen Spielstände gehören weiterhin zu Ascheplatz. Platzobjekte und Zuschauer stammen aus dem eigenen KickMind-Projekt (Stand `beaa0d9f7fdd61df8aeecc42fb1e084798e45136`). Die Anpassungen liegen vollständig in diesem Repository. Das Spiel benötigt weder eine Verbindung zu KickMind noch einen Download zur Laufzeit. Musik, Stadiongeräusche und Effekte sind offline verfügbar.

## Version 0.99.4 · Zu zweit und die Latte

- Zu zweit an einem iPad folgt die Kamera jetzt ruhig beiden Spielern. Bisher galt das nur auf breiten Handybildschirmen, am iPad zuckte das Bild bei jedem Zweikampf.
- Zu zweit und online geht der Schuss dorthin, wohin der Stick zeigt, ohne Stick in Blickrichtung. Aufs eigene Tor geht er nie.
- Bei Gegentoren bleibt das eigene Tor mit Latte und Pfosten im Bild.

## Version 0.99.3 · Gründliche Prüfung

- **Kauf:** Startete die App ohne Netz, war die Vollversion bis zum nächsten Start nicht zu kaufen. Jetzt fragt die App den Store erneut, sobald jemand die Seite öffnet, tippt oder das Netz zurück ist. Abbrechen meldet keinen Fehler mehr, und ein bezahlter, unterbrochener Kauf gilt auch ohne Netz sofort. Neuer Test `tests/store-test.cjs` mit nachgebautem Store.
- **Online und Zu zweit:** Wer den Anstoß liegen lässt, blockiert die Partie nicht mehr, nach fünf Sekunden geht es weiter. Jubel, Ton, Vibration, Konfetti und „SIEG!“ gelten jetzt für die richtige Seite. Abstoß und Ecke nennen den Namen statt „KI“.
- **Bedienung:** Ein liegender Daumen auf SPRINT wirkt nach Tor und Ausball weiter. Trainings lassen sich mit „Noch mal“ sofort wiederholen. Die Einstellungen führen dorthin zurück, wo sie geöffnet wurden.
- **Querformat:** „Weiterspielen“ und „Zum Menü“ stehen im Pausenmenü nebeneinander und sind immer zu sehen. Im Tricktraining sitzen die Sticks in den Ecken statt vor den Spielern. Das Startbild passt in seinen Rahmen.
- **Sonstiges:** Die Vorschau im Editor zeigt das gewählte Gesicht. Alle Tagesaufgaben kommen an die Reihe. Die Seite „Vollversion“ nennt auf iPhone und iPad auch das Onlinespiel. Der Regler für Effekte gilt für alle Töne. Zusammengesetzte englische Texte stimmen. Spieltexte werden nur noch geschrieben, wenn sie sich ändern. Der Datenschutztext nennt alles, was online an das Gerät des Gegners geht.

## Version 0.99.2 · Hinweise zur Gegnersuche

- Verbietet die Bildschirmzeit Mehrspielerspiele, sagt die App das vor der Suche. Findet Game Center niemanden, nennt der Hinweis die zwei häufigsten Ursachen, und der Testbericht enthält die Fehlernummer von Apple. Kennt Game Center die Version noch nicht, sagt die App das ebenfalls.

## Version 0.99.1 · Erste Rückmeldungen vom iPad

- Direktschuss, Kopfball, Flugkopfball, Volley und Fallrückzieher gehen nie mehr zum eigenen Tor. Zeigt der Stick nach hinten oder zur Seite, wählt er die Torecke. Auch ein Schuss aus dem Lauf geht nie mehr in Richtung eigenes Tor.
- iPad mit zwei Sticks: Sprint, Pass und Schuss sitzen neben dem Trick-Stick, die Infoleiste weicht aus.
- Ton: Ein Stopp, den das Gerät erst nach dem Zurückkehren ausführt, wird sofort aufgehoben.
- iOS wird mit Xcode 27 gebaut, das Apple ab April 2027 verlangt.

## Version 0.99.0 · 1 gegen 1 online

- **Online** (Schnelles Spiel → Online, nur iPhone und iPad): 1 gegen 1 über Game Center gegen Freunde oder jemanden, den Game Center findet. Kein eigener Server, keine laufenden Kosten.
- **So funktioniert es:** Beide Geräte rechnen dieselbe Partie. Übertragen werden nur Stick und Tasten, rund 3 kB pro Sekunde. Eine Eingabe gilt auf beiden Geräten im selben Bild, deshalb hat keiner einen Vorteil. Alle halbe Sekunde vergleichen die Geräte den Stand; weicht er ab, schickt eines den ganzen Zustand.
- **Verbindung weg:** Das Spiel wartet bis zu 15 Sekunden. Danach ist es abgebrochen und zählt nicht. Wer das Spiel verlässt, verliert. Eine Pause gibt es online nicht.
- **Regeln:** beide Figuren gleich stark, Platz und Spielzeit entscheidet das Los zwischen den Einstellungen beider. Keine Münzen, nur eine Bilanz. Die erste Partie ist gratis, danach braucht einer von beiden die Vollversion.
- **Zu zweit an einem Gerät:** Spieler 1 hatte durch seinen Spielertyp einen kleinen Vorteil. Jetzt sind beide gleich.
- Dateien: `www/js/online.js`, `native/gamecenter/`, Tests `tests/online-test.cjs` (zwei Spiele mit künstlicher Verzögerung) und `tests/online-browser-test.cjs`. Einrichtung bei Apple: `TESTFLIGHT.md`.

### Elfmeter und Aktionen in der Luft

- Elfmeterschießen: Den Punkt im Tor wählst du mit dem Stick oder einem Tipp, auch die Höhe. SCHUSS länger halten schießt nur fester. Der Pfeil ist von Anfang an zu sehen. Nach einem Tor ruht die Uhr, bis der nächste Ball liegt.
- Einstellungen → Zielpfeil: Immer, Nur im Training oder Aus.
- Kopfball, Flugkopfball, Seitfallzieher und Fallrückzieher haben Anlauf, Absprung, eine echte Wurfbahn und eine Landung. Der Flugkopfball nimmt den Ball tief, der Fallrückzieher hoch.
- Beim Rempeln geht die Schulter sichtbar in den Gegner.
- Torwart: Rückpässe nimmt er mit dem Fuß an statt sie in die Hände zu ziehen. Bleibt ein Ball vor dem Tor liegen oder verhungert ein Rückpass, kommt er heraus, nimmt ihn im Strafraum mit den Händen auf und spielt ihn weiter draußen mit dem Fuß. Ist ein Gegner früher dran, bleibt er im Tor.
- Nach einem Treffer im Training verblasst die Ballspur, und die Latte bleibt im Bild, wenn der Ball oben im Netz liegt.

### iPad und Abläufe

- Zwei Daumen vergrößern die Seite nicht mehr. Wer die App verlässt, findet das Spiel angehalten wieder, und der Ton kommt mit dem ersten Tipp zurück.
- Kürzeres Laden und weniger Aussetzer: Fertige Shader und Häuserbilder bleiben zwischen den Spielen erhalten, selten gebrauchte Teile werden mit dem ersten Bild vorbereitet. Ist das Gerät zu langsam, sinkt zuerst sofort die Bildgröße, und zwar auch in den Zwischenbildern.
- Der Testbericht nennt Hänger über 120 ms, den längsten Hänger, die Ladezeit, den Zoom und den Zustand des Tons.
- Im 1 gegen 1 holt sich der Gegner ein Bandenspiel, das nicht ankommt. Vorher blieb er stehen.
- Stärkere Gegner im 3+1 ab „Profi“: Sie verteidigen zu zweit, einer greift an, der nächste macht den Weg zum Tor zu. In jeder Liga sind die drei Vereine unterschiedlich stark, Park Rangers, Käfig Crew und Straßen-Elite sind die schwersten.

## Version 0.98.0 · Neue Figuren aus einem Guss

- **Alle Figuren** sind neu geformt: ein durchgehender Körper mit weichen Gelenken, echten Händen, Stofffalten, Schuhen mit Stollen und einem Gesicht, das Lider, Brauen und Mund bewegt. Sie gelten überall: Spiel, Torwart, Editor, Kiez, Startbildschirm und Menübilder.
- **Zehn Gesichter:** eigene Nase, Mund, Augen, Brauen, Kinn und eigenes Lächeln, dazu Sommersprossen, Stoppeln oder Kinnbart. Im Editor unter „Gesicht“ wählbar, Mitspieler und Gegner haben feste eigene Gesichter.
- **Lauf:** neu berechnet nach den Gelenkwinkeln echter Läufer. Die Füße rutschen nicht, die Schrittlänge passt zum Tempo.
- **Aussehen:** acht Frisuren, vier Mützen, Kette, Ohrringe, Torwarthandschuhe und Kapitänsbinde sind passend neu gebaut. Unter einer Mütze bleibt die Frisur erkennbar. Alter, Statur und Frauenfigur formen denselben Körper um.
- **Tempo:** Weit entfernte Figuren nutzen automatisch eine Stufe mit weniger als der Hälfte der Dreiecke, „Schnell“ und „Akku sparen“ immer.
- Die Publikumsfiguren bleiben einfach. Herstellung: `grafik/README.md`.

## Version 0.97.1 · Zu zweit ohne Haken, Gesichter

- **Zu zweit, Tempo und Kamera:** keine Zeitlupe mehr mitten im Spiel, sie traf immer auch den anderen. Die Kamera gleitet mit, statt bei jedem Ballwechsel zu schwenken, und geht näher heran.
- **Zu zweit, Steuerung:** Der Stick reagiert auch dann weiter, wenn der Daumen bei Tor oder Anstoß liegen bleibt (gilt auch allein). Ohne Ball heißen die Tasten REMPELN und GRÄTSCHE. Jeder Spieler wählt vor dem Anstoß oder in der Pause, auf welcher Seite sein Stick liegt.
- **Automatische Grafikstufe:** Die erste Stufe senkt nur noch die Auflösung, Licht, Schatten und Farben bleiben gleich. Gewechselt wird in einer Spielpause, und das Gerät merkt sich die Stufe drei Tage.
- **Platz:** Staub ist jetzt weich statt kantig, die hellen Flecken auf dem Hallenboden sind dezent, Regenringe in Pfützen feiner. Auf dem iPad quer liegt die Statuszeile unten zwischen den Daumen.
- Holt sich das System den Grafikspeicher zurück, geht es nach einer halben Sekunde mit leichterer Grafik weiter. Das steht dann auch im Testbericht.

- Wangenröte und Sommersprossen liegen jetzt in der Haut. Vorher standen sie als kleine Kugeln ab und sahen von der Seite wie zweite Ohren aus.
- Die roten Schrammen an Wange, Ellbogen und Knien sind weg, sie wirkten wie aufgeklebte Kugeln.

## Version 0.97.0 · Training und lebendiger Platz

- **Slalom:** acht Hütchen eng hintereinander, Kreidelinie und leuchtender Ring zeigen den Weg. Zwei Läufe, der zweite andersherum. Falsche Seite kostet 2 Sekunden, ein umgestoßenes Hütchen 1 Sekunde.
- **Alle Übungen:** kurze Anleitung vor dem Start, die Uhr wartet so lange. Die Kamera steht hinter der Figur mit Blick aufs Tor, unten steht immer der nächste Schritt.
- **Pfützen:** Wer hindurchläuft, hört und sieht es: Spritzer, Ringe im Wasser, danach nasse Fußspuren. Auch der Ball spritzt.
- **Platz:** Asche staubt, Grashalme fliegen bei Sprint und Grätsche, der Ball zieht bei Regen Wasser nach, auf trockenen Plätzen treibt Laub. Bei reduzierter Bewegung bleibt alles ruhig, auf niedriger Grafikstufe gibt es weniger davon.
- Das Schild mit dem Namen eines Spezialschusses verdeckt im Hochformat nicht mehr das Spielfeld.
- Der Platz ist beim Anpfiff nicht mehr kurz dunkel, während seine Oberfläche noch lädt.
- Flutlichtmasten, Bäume und Tore zwischen Kamera und Spiel werden kurz ausgeblendet, zum Beispiel beim Einkick.

## Version 0.96.1 · U-Bahn-Liste

- Gesperrte Viertel nennen ihre Bedingungen einzeln mit Häkchen und Fortschritt, statt „Pokal + 30 Ruf“. Dasselbe gilt im Turniermenü.
- Im Kiez bleiben Überschrift und „Zurück“ über der Liste stehen; nur die Einträge scrollen.
- Ruf und Münzen stehen im Kiez groß oben rechts.
- Nach einem Gegner, den man auf der Straße anspricht, und nach Kapiteln geht es an derselben Stelle im Kiez weiter.
- Graffitiwand: Wappen und Farbe erscheinen beim Antippen sofort an der Wand im Kiez, auch neben einem eigenen Bild. Jeder Punkt ist erklärt.
- „Über Ascheplatz“ auf dem Startbildschirm erklärt Spielarten, Steuerung, Einstellungen, Kiez, Karriere und Vollversion auf Deutsch und Englisch (`www/js/about.js`).

## Version 0.96.0 · Flüssiger, fairer, bereit für TestFlight
- Die fünf Gegnerstufen steigen gleichmäßig an. Der Sprung zwischen Amateur und Halbprofi ist weg, Profi und Weltklasse lassen mehr Gegenwehr zu.
- iPad: Spielfeld im Vollbild, größere Knöpfe und Menüs, hoch und quer.
- Wiederholungen ohne die dunkle Fläche oben links.
- Publikum mit weniger als der Hälfte der bisherigen Dreiecke, auf niedriger Grafikstufe noch sparsamer.
- Menütexte mindestens 12 Pixel groß, Beschriftungen im Spiel mindestens 10.
- Klare Grenze zwischen Gratis und Vollversion (`taste` in `app.js`): immer gratis sind 3+1 auf Rasen, die ersten drei Kapitel, der Slalom und die Figur. Alles andere lässt sich eine ganze Partie lang ausprobieren, spätere Kapitel und Pokale gehören zur Vollversion.
- Impressum, Datenschutz und Lizenzen in Endfassung; Support- und Datenschutzseite für die Stores in `docs/`.
- iOS-Paket meldet Deutsch und Englisch sowie die Verschlüsselungsangabe selbst.

## Version 0.95.1 · Entwicklercheck

- **Grafikspeicher:** Schattenkarte und Bodenkörnung jeder Partie blieben liegen, etwa 17 MB pro Spiel. Beides wird jetzt freigegeben, ein Test zählt nach.
- **Spielstand:** Beschädigte Angaben zum Spieler lassen kein Spiel mehr abstürzen.

## Version 0.95.0 · Zu zweit an einem Gerät

- **Zu zweit:** 1 gegen 1 an einem Handy im Querformat, jede Seite mit eigenem Stick und drei Tasten. Eine eigene Kamera hält beide im Bild. Ein Controller steuert Spieler 2, zwei Controller beide, am PC teilen sich beide die Tastatur.
- **Gleiche Regeln für beide:** gleiche Werte, gleiche Zweikämpfe. Wer heranstürmt, fällt auf Tricks herein, wer wartet, bleibt dran. Partien zu zweit bringen keine Münzen, Medaillen oder Rekorde.

## Version 0.94.0 · Ziele und Anleitung

- **Ziele:** 17 Medaillenreihen mit Bronze, Silber und Gold, fünf Rekorde und jeden Tag eine kleine Aufgabe. Alles liegt offline auf dem Gerät. Ein verpasster Tag kostet nur die Serie.
- **Erstes Spiel mit Anleitung:** Laufen, Passen, Trick, Sprint, Schuss, Ballgewinn und Tor werden einzeln erklärt. Die Uhr läuft erst danach. In den Einstellungen jederzeit wiederholbar.

## Version 0.93.0 · Großes Spielfeld im Hochformat

- **Ganzer Bildschirm:** Im Hochformat füllt das Spielfeld das Handy, Anzeige und Tasten liegen darüber. Die Übersichtskarte sitzt klein oben links.
- **Schärfere Böden:** Die Körnung von Rasen, Asche und Käfig lag über den ganzen Platz gestreckt und wirkte verschwommen. Sie ist jetzt fein gekachelt, auch bei Regen und Flutlicht.

## Version 0.92.0 · Torschusslinie

- **Torschusslinie**: Option für 1 gegen 1 und 1+1, standardmäßig aus. Tore zählen erst ab der gestrichelten Linie (halbe Strecke oder nah am Tor), für beide Seiten. Beim Überqueren vibriert es und der Schussknopf wird frei.
- **Bedienung**: Anstoß bleibt auf dem Handy immer sichtbar, abgeschnittene und schlecht lesbare Texte in Training und Karriere korrigiert.

## Version 0.91.0 · Einstellungen, Torwart, Publikum

- **Einstellungen**: eigene Seite über das Zahnrad. Schwierigkeit, Tempo, Spielerwechsel, Kamera beim Anstoß, Steuerung, Stick links oder rechts, Knopfgröße, Vibration, Lautstärken, Musikstück, Grafik und Testbericht.
- **Fünf Stufen**: Anfänger, Amateur, Halbprofi, Profi, Weltklasse. Verschiebt auch die Gegner in Kiez, Pokal und Liga.
- **Torwart im Passspiel**: Zum eigenen Tor lenken und PASS spielt zurück, auch im 1+1. Danach wählt PASS den Abwurf und SCHUSS den Abschlag. Ohne Eingabe spielt er selbst weiter.
- **Musik**: vier neue Stücke im Menü, selbst komponiert und mit `ton/musik.py` erzeugt. Sie wechseln sich ab oder werden fest gewählt.
- **Publikum**: Olé, Trommeln mit Hey, Pfiffe, Lachen, Tröte. Dazu La Ola, Klatschen im Takt des Gesangs und Köpfe, die dem Ball folgen.
- **Kleinigkeiten**: Abklatschen nach jedem zweiten Teamtor, Zuschauer werfen den Ball zurück.

## Version 0.90.1 · Bewegung und Ton

- **Gewicht**: Antritt aus tiefer Vorlage, Abstoppen über das vordere Bein mit Nachschwingen, Neigung in der Kurve. Nur im Bild, die Steuerung bleibt so direkt wie vorher.
- **Steuerung**: Einfach oder 2 Sticks lässt sich auch im Pausenmenü und unter „Einstellungen“ umstellen, gilt für alle Spielarten samt Kiez.
- **Übergänge**: Jede Aktion geht aus genau der sichtbaren Haltung zurück in den Lauf.
- **Varianten**: drei Passarten je nach Richtung und Tempo, drei Ballannahmen, drei Ausschwünge nach dem Schuss.
- **Gegner**: zusammengebissene Zähne im Zweikampf, Grinsen nach Ballgewinn, acht eigene Jubelgesten.
- **Ton**: 50 echte Aufnahmen für Schuss, Ballführung, Netz, Zaun, Pfosten, Schritte, Pfeife, Spieler und Publikum. Je nach Boden anders, links und rechts passend zum Bild.
- **Publikum**: raunt bei Chancen, jubelt beim eigenen Tor, stöhnt beim Gegentor und klatscht in engen Schlussphasen.
- Alle Aufnahmen sind CC0 (`ton/quellen.txt`), zugeschnitten mit `ton/pack.py`. Ein Kommentator fehlt, weil bisher keine passende freie deutsche Stimme gefunden ist.

## Version 0.86.0 · Körperduell im 1 gegen 1

- **Schulter an Schulter**: Berühren sich beide, lehnen sie sich gegeneinander. Kraft und Stickrichtung entscheiden, wer Boden verliert. Kein Zufall.
- **Schieben und Kontern**: Sprint antippen schiebt. Holt der Gegner aus, leuchtet der Knopf als „Kontern“. Wer verliert, stolpert oder fällt. Der Ballführer verliert dabei den Ball.
- **Antritt**: erst ruhig führen, dann Sprint. Der Verteidiger reagiert einen Moment später.
- **Haltung**: tiefe Knie, Arme am Gegner, langer Ausfallschritt beim Stochern. Die Kamera rückt im Duell näher.
- Gilt für 1 gegen 1 und 1+1. Im 3+1 bleiben die Kontaktregeln unverändert.

## Version 0.85.0 · Grafik aus Blender

- **Vorschaubilder** für 3+1, 1+1 und 1 gegen 1, in Blender gerendert mit denselben Figuren (`grafik/export.cjs`, `grafik/key.py`).
- **Figuren**: weiche Oberfläche statt Schraffur und schwarzer Kontur, feineres Netz.
- **Licht**: echte weiche Schatten von Spielern und Ball, nachts aus dem Flutlicht.
- **Böden, Bäume und Häuserzeilen** kommen aus Blender (`grafik/grit.py`, `grafik/tree.py`, `grafik/houses.py`).
- **Kiez-Straße und Vereinsheim**: Ladenfronten mit Innenräumen für drei Tageszeiten und das Vereinsheim in fünf Ausbaustufen (`grafik/street.py`).
- **Halle**: blauer Sportboden mit Kratzern, gelben Linien und Flutlichtkegeln, dunkle Wände. Die Längstribüne ist auch im 3+1 besetzt.
- **Zuschauer** runder und ohne schwarzen Rand, **Startbild und Menü-Hintergrund** als Bolzplatz vor der Häuserzeile (`grafik/stage.py`).
- „Direkt“ und „Akku sparen“ behalten Silhouetten, Konturen und die einfache Kulisse. Auf Automatik schaltet das Spiel selbst zurück, wenn ein Gerät nicht nachkommt.

## Version 0.81.0 · Der Kiez als begehbare Straße

- **Kiez auf Augenhöhe**: eine 3D-Straße mit Kiosk, Friseur, Zuhause, Bolzplatz, Vereinsheim, Sneakerladen, Hinterhof, Graffitiwand und U-Bahn. Ziehen zum Laufen, Tippen auf Häuser und Leute, am Rechner Pfeiltasten und Eingabe.
- **Leute auf der Straße**: Die Gegner des Viertels warten vor den Häusern. Wer das nächste Kapitel erzählt, trägt ein Ausrufezeichen.
- **Läden**: Die Kamera fährt ans Schaufenster, die Auswahl liegt darunter. Ausbauten, Graffiti und Vereinsheim sind auf der Straße zu sehen.
- Jedes Viertel hat eigene Farben und eine eigene Tageszeit. Zielschießen und Kiez-Parcours bleiben in der Ansicht von oben.
- **Abpfiff**: laute Schiedsrichterpfeife mit drei Pfiffen, dazu steht das Spiel kurz still und zeigt den Endstand. Erst danach folgen Jubel oder Ergebnis. Auch die übrigen Pfiffe klingen jetzt nach Pfeife.
- **1+1 als eigene Karte**: ein Feldspieler und ein KI-Torwart je Seite, direkt unter „Schnelles Spiel“. Die drei Karten zeigen jetzt Szenen mit den echten Spielfiguren.

## Version 0.80.0 · Technik für die öffentliche Beta

- **Akku sparen** unter „Einstellungen“: halbe Bildrate und kleinere Auflösung bei gleichem Spieltempo.
- **Controller in allen Menüs**: Stick oder Steuerkreuz wählt, A bestätigt, B geht zurück, Start pausiert und setzt fort.
- **Testbericht**: Bildraten der letzten acht Partien, Fehlermeldungen, unerwartete Abbrüche und Gerätedaten zum Kopieren oder Teilen. Die App sendet nichts von selbst.
- Der Browsertest prüft die Menüs in sechs iPhone- und iPad-Größen.

## Version 0.75.0 · Der Kiez erzählt eine Geschichte

- Zehn Kapitel mit drei Legenden: Roxy, Keno und Nova waren einmal eine Mannschaft. Jedes Kapitel beginnt und endet mit einer Szene in 3D, dazwischen steht eine Aufgabe auf dem Platz (Duell, Street Battle, Elfmeter, 1+1 und zum Schluss 3+1 gegen die Straßen-Elite).
- Das Vereinsheim hinter dem Tor verändert sich mit der Geschichte und steht auch neben dem Ascheplatz.
- U-Bahn statt Fahrrad zwischen den drei Vierteln.
- Graffitis selbst sprühen: acht Farben, drei Breiten. Das Bild hängt im Kiez und im Spiel auf Asche.
- Die Stationen im Roadmap-Dokument hießen 0.65. Die Versionsnummer steigt trotzdem weiter, weil 0.70 schon ausgeliefert war.

## Version 0.70.0 · Plätze mit Eigenleben, Einlauf und Siegerehrung

- **Plätze greifen ein.** Bei Regen liegen auf Rasen, Asche und im Käfig feste Pfützen, die einen flachen Ball bremsen. Trockene Asche hat ausgetretene Löcher, über die ein harter Flachpass hüpft. Beides liegt punktsymmetrisch, gilt auch für Schusshilfe und Torwart, und die KI meidet Flachpässe durchs Wasser. Die Halle bleibt eben und schnell.
- **Umgebung.** Der Käfigzaun schwingt, wo der Ball einschlägt. Der Hallenboden spiegelt das Licht. Hinter Asche und Rasen fährt ab und zu ein Radfahrer vorbei.
- **Einlauf.** Beide Teams laufen ein, klatschen ab und nehmen ihre Plätze ein (3,5 Sekunden, ein Tipp überspringt).
- **Siegerehrung.** Nach dem Abpfiff feiern die Sieger im Mittelkreis, nach Pokalsieg oder Meisterschaft mit Pokal. „Weiter“ überspringt sie. Unentschieden haben keine.
- **Spieler des Spiels** aus Toren, Vorlagen, Paraden, Ballgewinnen und Tricks.
- **Highlights.** Alle Tore und bis zu drei Flugparaden nacheinander, aus wechselnden Kameras.
- **Noch mal.** Freie Spiele lassen sich nach dem Abpfiff sofort gegen denselben Gegner wiederholen.
- Mit „Bewegung reduzieren“ entfallen Einlauf und Siegerehrung.

## Version 0.60.0 · Teams mit Charakter, Finten und Flow (3+1)

- **Neun Gegnerteams.** Jedes hat eigenes Trikot, eigene Gesichter, einen Kapitän, eine Spielweise und einen Superschuss. In der Liga stehen sie fest, im freien Spiel wählbar („Gegnerteam“) oder zufällig. Ähnelt ihr Trikot deinem, laufen sie im Ausweichtrikot auf.
- **Superschuss der Gegner.** Der Balken unter dem Teamnamen füllt sich durch Pässe, Ballgewinne und Gegentore. Ist er voll, lädt der Kapitän (goldener Ring) sichtbar auf. Solange er lädt, kann man ihm den Ball abnehmen.
- **Schussfinte.** Schuss halten und dabei Pass drücken, jetzt auch im 3+1 und gegen Torhüter: Der Torwart wirft sich in die angetäuschte Ecke, der nächste Verteidiger geht in den Block. Beide merken sich die Finte 3, 7 oder 12 Sekunden (Leicht, Mittel, Schwer).
- **Flow.** Abwechslung in einem Angriff (Pass, Bande, Trick, Steilpass, Hacke, Finte) bringt Flow: etwas mehr Tempo, genauere Pässe, 40 % mehr Power. Ballverlust beendet ihn.
- **Mitspieler.** Wird der Flügelspieler gestellt, hinterläuft ihn ein Mitspieler.
- **Spielstand.** Wer kurz vor Schluss zurückliegt, wirft alles nach vorn; wer führt, steht tiefer.
- **Rempler.** Treffen sich zwei bei vollem Tempo, geht der Ballführende zu Boden. Harte Teams schaffen das ab „Mittel“ immer.

## Version 0.51.1 · Größen beim Jubel, Verteidigung im 1 gegen 1

- **Nahaufnahmen.** Auf dem Platz sind die Figuren zur Lesbarkeit übergroß. Beim Torjubel und in den Zwischenschnitten haben sie jetzt die richtige Größe neben Zuschauern, Toren und Bäumen.
- **Gegner im 1 gegen 1.** Er stellt den Weg zum Tor zu, statt hinterherzulaufen. Mit Ball am Fuß ist der eigene Sprint nur noch knapp schneller, solange ein Verteidiger in der Nähe steht. Nach einem gelungenen Trick ist er wieder voll da, auf „Mittel“ und „Schwer“ steht der Gegner aber schneller wieder auf.

## Version 0.51.0 · 3+1, 1+1 und Torhüter

Schusskraft, Flugbahnen, Reichweite der Torhüter und KI sind unverändert.

- **Torhüter.** Sie stehen aufrecht, solange der Ball weit weg ist, und gehen mit offenen Handschuhen tief, wenn er näher kommt. Gerade Schüsse fangen sie mit beiden Händen und tragen den Ball vor dem Körper. Beim Hechten greift eine Hand zum Ball, die zweite schützt vor dem Körper statt in die Luft zu zeigen.
- **Paraden.** Lenkt der Torwart einen Schuss ins Aus, zeigt die Kamera ihn kurz. Es gilt dieselbe Grenze wie bei vergebenen Chancen: höchstens alle zwölf Sekunden, die Spieluhr steht.
- **Körpersprache.** Freie Mitspieler heben den Arm und fordern den Ball. Nach Chancen, Paraden und Gegentoren reagiert jeder etwas später und anders: Applaus, Hand über die Stirn, Hände in den Hüften.
- **Kamera.** Im 3+1 ist sie im Querformat näher dran und steht leicht seitlich. Sie weitet sich, wenn ein Mitspieler sonst aus dem Bild liefe. Bei Paraden rückt sie jetzt auch im 1+1 näher heran.

## Version 0.50.1 · Außenrist und Hände

- **Außenrist.** Das Bein bleibt in der Hüfte: kurzer, flacher Stoß mit gebeugtem Knie und eingedrehtem Fuß. Auch der Innenrist schwingt weniger weit quer.
- **Hände.** Feldspieler haben größere Hände mit einzelnen Fingern und Daumen. Nach einer vergebenen Chance liegen sie am Kopf, auf den Knien oder in den Hüften.

## Version 0.50.0 · Musterspiel auf der Asche

Der neue Look wird zuerst am 1 gegen 1 abgestimmt. Schusskraft, Flugbahnen und KI sind unverändert.

- **Drei Schussarten.** Drall nach rechts ist ein Innenrist, Drall nach links ein Außenrist, harte und hohe Bälle kommen mit Vollspann. Fuß, Oberkörper und Durchschwung unterscheiden sich, das Bein schwingt länger aus. Die Figuren schießen mit links.
- **Körpersprache.** Nach einer vergebenen Chance fasst sich der Schütze an den Kopf, stützt sich ab oder tritt in die Asche. Der Gegner atmet auf. Bei knappen Fehlschüssen zeigt die Kamera höchstens alle zwölf Sekunden etwa eine Sekunde lang den Schützen. Die Spieluhr steht dabei.
- **Ohne Ball.** Wartende Feldspieler stehen auf den Fußballen, gehen leicht in die Knie und verlagern ihr Gewicht.
- **Bild.** Auf Handys im Querformat füllt der Platz den ganzen Bildschirm, in allen Spielarten. Im 1 gegen 1 ist die Kamera näher dran.
- Reduzierte Bewegung im Betriebssystem schaltet Körpersprache, Zwischenschnitt und längeres Ausschwingen ab.

## Version 0.48.0 · Fundament

- **Spielstand.** Der Stand der letzten Sitzung bleibt als zweite Generation erhalten. Ein beschädigter Stand wird beiseitegelegt statt überschrieben, danach greifen die Vorgängerversion oder die Sicherung außerhalb des WebViews. Die App setzt jetzt iOS 16 voraus.
- **Proberunden.** Eine Proberunde ist erst mit dem Abpfiff verbraucht. Ein abgebrochenes Pokalspiel lässt sich in derselben Runde neu beginnen.
- **Android-Zurück-Taste.** Im Spiel öffnet und schließt sie die Pause, in Menüs geht sie einen Schritt zurück, auf der Startseite verlässt sie die App.
- **Flüssige Bilder.** Die Anzeige berechnet Zwischenbilder zwischen zwei Rechenschritten. Bei „Ruhig“ und „Street“ gibt es keine doppelten Bilder mehr. Spielablauf und Regeln sind unverändert.
- **Automatische Grafik.** Sie misst auf jedem Gerät und regelt unter etwa 49 Bildern pro Sekunde in zwei Stufen herunter. Begrenzt das Gerät selbst die Bildrate, bleibt die gute Darstellung erhalten.
- **3D nach App-Wechsel.** Entzieht das System den Grafikspeicher, baut die App die 3D-Ansicht in der laufenden Partie neu auf.
- **Ränder.** Menüs, Anzeige und Sticks halten Abstand zu Dynamic Island, Notch und runden Ecken.
- **Vibration.** Eigene Ballkontakte, Zweikämpfe, Pfosten und Tore sind spürbar. Abschaltbar unter „Einstellungen“. Das kleine Plugin liegt unter `native/haptics` und braucht keine Berechtigung.
- **Builds.** `package-lock.json` legt alle Abhängigkeiten fest.

## Version 0.47.0 · Gameplay & Impact

- Bei gezielten Pässen zählt der Winkel stärker. Der türkise Doppelring markiert den Empfänger. Beim Loslassen des Sticks während eines kurzen Passtipps bleibt die letzte Richtung kurz erhalten.
- Bei einer Flanke kannst du den automatisch gewählten Abschluss noch bis kurz vor Ballkontakt per Wischgeste ändern. Die Anzeige bestätigt deine Wahl.
- Härtere Schüsse lösen einen kurzen Kameraimpuls aus. Die Option für reduzierte Bewegung im Betriebssystem unterdrückt ihn und die Zeitlupe.
- Schnellere Stopps und Richtungswechsel, etwas weitere Sprintkontakte, winkelabhängige Pfostenabpraller und mehr Ruhe beim automatischen Spielerwechsel.

## Version 0.46.0 · iOS und TestFlight

Auf `main` baut GitHub eine App für den iOS-Simulator. Über einen manuellen Lauf lässt sich nach erfolgreichen Tests eine signierte IPA erzeugen und optional zu App Store Connect hochladen. [Anleitung für TestFlight](TESTFLIGHT.md)

## Version 0.45.0 · Vom Doppelpass zum Fallrückzieher

Diese Version fasst die Arbeitspakete 0.36 bis 0.45 zusammen.

- **0.36 · Passspiel.** Mit dem linken Stick auf den Mitspieler zeigen. Der türkisfarbene Ring zeigt das Passziel. PASS kurz antippen für ein flaches Zuspiel, zweimal schnell tippen für einen Steilpass. SPRINT + PASS startet den Doppelpass. Wenn FLANKE am Flügel erscheint, genügt ein Tipp zum Flanken.
- **0.37 · Flankenschule.** PASS halten, bis die Flanke startet. Während der Ball fliegt, am rechten Stick nach unten für einen Fallrückzieher, seitlich für einen Seitfallzieher oder nach oben für einen Flugkopfball wischen. SCHUSS wählt einen Abschluss passend zum Zuspiel. Eine manuelle Wahl bleibt erhalten. Unter Training → Flankenschule alle vier Abschlüsse mit automatischen Zuspielen üben.
- **0.38 · Ballkontakt.** Standbein, Ausholen, Hackenpass und Ballannahme haben eigene Bewegungsphasen. Ohne Abschluss nimmt der Empfänger die Flanke mit der Brust an.
- **0.39 · Abwehr.** Torhüter kommen heraus und lassen Bälle in unterschiedliche Richtungen abprallen. Rivalen passen ihr Verhalten an wiederkehrende Angriffe an.
- **0.40 · Arcade.** Über Grätschen springen, Gegner aus dem Gleichgewicht bringen und die Spezialschüsse Banane und Donner ausprobieren.
- **0.41 · Grafik.** Neue Gesichtsdetails und Schuhe, Lichtstimmungen, Staub und Wetter auf dem Platz.
- **0.42 · Mein Kiez.** Am Kiosk sechs Aufträge nacheinander erledigen und die Belohnungen abholen. Im Hinterhof dauern die Duelle 45 Sekunden. Im Tunnelduell zählt nur ein erfolgreicher Beinschuss. Dafür am rechten Stick nach unten und dann nach oben wischen oder in der einfachen Steuerung TRICK antippen. Beim Zielschießen in fünf Versuchen den beweglichen Ring treffen.
- **0.43 · Heimvorteil.** Zuhause Ergebnisse und Pokale ansehen, Revanche spielen und den Platz mit Münzen ausbauen. An der Graffitiwand Wappen und Farben ändern. Für die Rekrutierung einer Legende den Viertelpokal gewinnen oder die Legende zweimal besiegen.
- **0.44 · Spielinszenierung.** Einlauf, Torjubel und Kameraführung bei Wiederholungen von Flugabschlüssen wurden erweitert.
- **0.45 · Ton und Leistung.** Hörbare Ballkontakte und Schlusssekunden, begrenzte Effekte und zusätzliche Tests für Steuerung, Kiez und Darstellung. Die Musik bleibt im Menü.

## Version 0.35.1 · Torlinie, Spielerwechsel und Schlussphase

Auch beim Dribbeln in Halle und Käfig zählen Tore und Eigentore. Der Ball muss zwischen den Pfosten und unter der Latte die Linie überqueren. Außerhalb des Tores bleibt die Bande geschlossen. Beim automatischen Wechsel im 3+1 bleibt ein gesteuerter Lauf bei ähnlich guten Abständen erhalten. Eine deutlich bessere Position, eine unmittelbare Chance zur Balleroberung oder ein ausgefallener Verteidiger erlauben den Wechsel. Die letzten fünf Spielsekunden erscheinen als große Ziffern an der Uhr. Bei Spielunterbrechungen bleibt die Zeit stehen.

## Version 0.35.0 · King of the Kiez

Die Arbeitspakete 0.28 bis 0.35 sind in einer Veröffentlichung zusammengefasst. Für eine einzelne Partie unter **Schnelles Spiel → 1 VS 1 → Spielart** wählen. Über **Mein Kiez → King of the Kiez** oder **Karriere → Street-Karriere** geht es direkt zum Turnier und zu den Rivalen. Die bisherige 3+1-Liga bleibt separat spielbar.

**0.28 · Start und Duelle.** Bis zur ersten gerenderten Jonglierszene steht das Zeichen von Ascheplatz im Staub. Das klassische Duell hat 68 statt 90 Einheiten breite Tore. Vor dem Schuss den linken Stick ausrichten und abbremsen. Querbewegung, schlechter Stand und ein zu weit vorgelegter Ball wirken sich auf Flugrichtung und Schusskraft aus. Die Zielvorschau berechnet dieselbe Abweichung. Wer ohne Ball umdreht, kann früher gegenhalten. Eine Rettungsgrätsche mit ausreichend Ausdauer reicht weiter und hat eine längere Erholungszeit. Die KI entscheidet anhand von Ballkontrolle, Winkel, Distanz und Abwehrposition. Auch eine freie Schussbahn erfordert eine sichtbare Ausholbewegung.

**0.29 · Street Battle und Freestyle.** Im Battle zählt nur ein abgeschlossener Trick am Gegner mit Ballbesitz hinter der Abwehr. Ein erfolgreicher Trick bringt einen Bonuspunkt, ein hoher Trick zwei, ein Tunnel drei. Beide Seiten sammeln je bis zu 15 Punkte. Wer trifft, bekommt einen Punkt und den eigenen Bonus. Beide Konten verfallen bei jedem Treffer. Freestyle wertet zusätzlich kontrollierte Finten im freien Raum und jeden dritten Jonglierkontakt. Dort zählen Punkte sofort. Beide Modi sperren dieselbe Wertung für 3,2 Sekunden pro Seite. Tore und Punkte werden getrennt gezählt.

**0.30 · 1+1.** Beide Seiten haben einen Feldspieler und einen KI-Torwart. Gespielt wird auf große Tore. Die Keeper reagieren auf Schussbahn und Höhe und eröffnen das Spiel wieder selbst. Der Feldspieler bleibt angewählt.

**0.31 · Pokal.** Acht Teilnehmer spielen drei K.-o.-Runden. Pro Viertel gibt es einen gesetzten Titelverteidiger in der anderen Hälfte des Turnierbaums. Die anderen Begegnungen werden simuliert. Bei Gleichstand folgen Abschnitte von 25 Sekunden bis zum ersten Tor. Nach jeder abgeschlossenen Runde wird der Zwischenstand gespeichert. Ein abgebrochenes Spiel kann in derselben Runde neu begonnen werden. Eine Niederlage beendet den Lauf.

**0.32 und 0.33 · Mein Kiez.** Zum Laufen auf den Boden tippen, zum Herausfordern auf einen der drei Spieler mit Ring. Auch das Fahrrad lohnt einen Blick. Beim ersten Sieg über einen Rivalen gibt es 10 Ruf und insgesamt 30 Münzen. Unter „Rivalen“ lassen sich besiegte Spieler einem der drei Kaderplätze zuweisen. Bereits verpflichtete Spieler bleiben bei einem Wechsel im Spielereditor verfügbar. Streetwear enthält drei neue Outfits und drei Accessoires für erspielte Münzen. Der Zeitparcours und die bisherigen Sternbelohnungen bleiben erhalten.

**0.34 · Street-Karriere.** Der Aschehof spielt auf Asche mit Minitoren. Am Hafenring gibt es Street Battle im Regen und im Neonpark 1+1 in der Halle. Das nächste Viertel braucht den vorherigen Pokal und 30 beziehungsweise 60 Ruf. Es gibt sieben Rivalen und eine versteckte Aufgabe pro Viertel. Der Platzrekord erfasst die meisten gelungenen Tricks in einer einzelnen Herausforderung vor Ort.

**0.35 · Inszenierung.** Rivalen werden mit Kamerafahrt und eigener Geste vorgestellt. Pokalsiege schalten Ascheheber, Hafenschere oder Neonrolle frei. Den gewünschten Pokaltrick unter „Schnelles Spiel“ bei der Spielvorbereitung wählen. Auf dem Platz Sprint halten und TRICK antippen. Mit zwei Sticks Sprint halten und den rechten Stick nach unten schnippen. Der zuletzt gewonnene Trick ist automatisch aktiv. Reduzierte Bewegung deaktiviert die zusätzliche Kamerafahrt.

Die Offline-Browserversion ist frei testbar. In der nativen Testversion gilt die bisherige Vollversionsregel mit Proberunden. Neue Duellvarianten und die drei Pokalrunden je Viertel haben getrennte Proberunden. Spielstände, Münzen, Kader und Pokale bleiben lokal.

## Version 0.27.0

Die Arbeitspakete 0.21 bis 0.27 sind in dieser Version gebündelt. Die Nummern beschreiben die Schwerpunkte, es gibt keine sieben separaten Veröffentlichungen.

**Abpfiff und Tore.** Die letzten fünf Sekunden zählen gut sichtbar herunter. Die Uhr bleibt bei 0:00 stehen, während ein begonnener Schuss, ein bereits angesetzter Luftabschluss oder ein laufender Schuss nach einem seitlichen Abpraller ausgespielt wird. Bloßes Laden oder normale Pässe verlängern das Spiel nicht. Ein bereits abgewehrter Ball führt zu keinem neuen Angriff. Das Netz reagiert auf die Wucht des Treffers. Vor der Wiederholung bleibt die Spielkamera 0,72 Sekunden auf dem Tor. Bei einem letzten Treffer erscheint das Ergebnis ohne weiteren Anstoß.

| Paket | Im Spiel |
| --- | --- |
| 0.21 Bewegung und Zweikampf | Zweimal innerhalb von 0,32 Sekunden Sprint antippen, um den Ball vorzulegen. Ein freier Ball kann abgefangen werden oder ins Aus laufen. Bei einer scharfen Wende stemmt sich der Spieler auf den Außenfuß. Rempler berücksichtigen Geschwindigkeit und Gewicht. |
| 0.22 Figuren und Plätze | Nasse Trikots bekommen einen Lichtsaum, Grätschen hinterlassen Spuren, auf Asche sammeln sich Spritzer an Beinen und Hose. Trikots und Schuhe haben zusätzliche Nähte, Säume und Stollen. |
| 0.23 Arcade | Rechtsstick → ↑ für Chop, → ↓ für Hokuspokus. Dazwischen kurz in die Mitte. In der Akademie stehen beide einzeln sowie die Folge „Ballkünstler“ bereit. Im Käfig oder in der Halle im 1vs1 einen Bandenpass spielen, dann die Richtung wählen und für die Direktabnahme auf Schuss tippen. In den ersten 0,18 Sekunden nach dem Abpraller zählt ein perfekter Kontakt. |
| 0.24 KI | Die Flugprognose berücksichtigt Drall, Spezialschüsse, Bodenreibung, Regen und die Seitenbande. Bevor der Torwart abspringt, kann er noch einen Schritt machen. Auch der Verteidiger im 1vs1 muss die Abfangposition physisch erreichen. |
| 0.25 Kamera und Tore | Die Verfolgerkamera führt durch den Schuss. Nach Abpfiff unter „Tore ansehen“ einen Spielstand wählen. Mit Regler, Pause, Tempo und Kamerawahl lassen sich die letzten sechs Tore dieser Partie ansehen. Beim Verlassen des Ergebnisses werden die Aufnahmen verworfen. |
| 0.26 Atmosphäre | Die Menge reagiert auf Torchancen, knappe Fehlschüsse und enge Schlussphasen. Der Schlusspfiff hat drei Teile. Musik bleibt im Menü. |
| 0.27 Kiez und Karriere | Unter „Mein Kiez“ im Parcours nacheinander sechs Ringe anlaufen. Die Zeit startet mit der ersten Bewegung. Der erste Abschluss schaltet das Outfit Ascheglut frei. Die Karriere enthält Spielplan, drei gegnerische Spielweisen, ein Bonusziel pro Spieltag und ein Archiv der letzten acht abgeschlossenen Spielzeiten. Jedes erreichte Ziel bringt einen zusätzlichen Stern. |

**Technik.** Die Anzahl der sichtbaren Bodenspuren ist begrenzt. Die schnelle Grafikstufe und der automatische Leistungsmodus verwenden eine niedrigere Pixelobergrenze. Alte Spielstände bleiben nutzbar. Fehlende Einzelergebnisse aus früheren Versionen werden nicht nachträglich erfunden. Der [Godot-Vergleich](prototype/README.md) stellt die Ballphysik für sieben Fälle mit 420 Messpunkten gegenüber. Die App verwendet weiterhin Three.js.

## Street-Update 0.20.0

- Auf dem Startbild jongliert dein Spieler auf roter Asche. Die kleinen Schrammen gehören nur zum Titelbild. Tippe auf die Figur für einen höheren Ball beim nächsten Kontakt.
- **Mein Kiez** öffnet den begehbaren 3D-Platz. Tippe auf den Boden oder auf eines der sechs Ziele. Über die Platzkarte wählst du den Untergrund für die nächste Partie. Unter Streetwear sind Original und Lagune sofort verfügbar, Sonnenfeuer ab einem Stern und Mitternacht ab drei Sternen. Jeder Sieg und jedes bestandene Training bringen einen Stern. „Schnelles Spiel“ führt weiterhin direkt zur Moduswahl.
- **Schusskontrolle** im normalen Spiel. Mit dem linken Stick zielen und beim Laden die Schusstaste nach oben ziehen für einen Lupfer, nach unten für einen flachen Schuss oder zur Seite für Drall. Am Gamepad übernimmt das während des Ladens der rechte Stick. Zur Mitte zurückkehren für einen normalen Abschluss. Außerhalb der Spezialaktionen bleibt die Richtung frei.
- **Spieleinstellungen** bieten sechs alternative Spezialschüsse. Feuerhammer ist flach und hart, Blitzschuss beschleunigt im Flug, Tornado dreht zur Seite, Meteor fällt steil, Erdbeben springt hoch und Phantom flattert. Für den gewählten Schuss die volle Energieleiste abwarten und POWER ohne Wischbewegung laden. Sprint beim Loslassen aktiviert die Alternative des Spielertyps.
- **Vier neue Finten** am rechten Stick. Zwischen den Impulsen kurz zur Mitte zurückkehren. ↑ ↓ Sombrero, ↓ ↓ Hackenlupfer, → → Reverse Elastico, ↑ → Around the World. Im Training gibt es Einzelübungen und die Freestyle-Folge.
- **Wandlauf** im 1vs1. Im Käfig oder in der Halle dicht an der seitlichen Bande Sprint halten und Pass antippen. Vor dir muss noch Platz zum Vorbeiziehen sein. Der Ball prallt in den Lauf zurück und kann abgefangen werden.
- **Bewegung und Kamera**. Neue Übergänge, Stützfuß und Körperneigung, geänderte Trickposen und Ballbahnen. Die Kamera geht im Zweikampf näher heran und wechselt bei der Torwiederholung zum Pfosten. Bei reduzierter Bewegung entfällt der zusätzliche Schnitt.
- **Atmosphäre draußen**. Wähle Flutlicht oder Regen. Auf nassem Untergrund springt der Ball niedriger und rollt länger. Der Torwart berücksichtigt die Flugbahn bei der Abwehr. Im 3+1 suchen Mitspieler freiere Passwege.
- **Technikvergleich**. Unter [prototype](prototype/README.md) liegt eine getrennte Godot-4-Testszene mit derselben Referenzbahn. Die App verwendet weiterhin Three.js.

## Spieler, Training und Straßenfußball in 0.19.1

- Unter „Team & Spieler“ stehen sechs Haarfarben samt Blond sowie der Farbmischer zur Wahl. Zwei Farbfelder und der Regler bestimmen die Mischung. Der Farbwähler neben der Überschrift setzt direkt eine eigene Farbe. Alter und Statur lassen sich bei gleichbleibendem Kameraabstand vergleichen. Kappe vorwärts oder rückwärts, Bommelmütze, Fischerhut, Ketten und Ohrringe werden mit dem Spieler gespeichert. Unter einem Hut ist die Frisur kurz, beim Absetzen erscheint die gewählte Frisur wieder.
- Die Bolzplatz-Akademie hat drei Trickfolgen und sieben Einzelübungen. Erst die geforderte Bewegung am rechten Stick zählt. Bei Doppelgesten den Stick kurz durch die Mitte führen. Am Computer ersetzen I, J, K und L die vier Richtungen, R löst die Halbkreisbewegung aus. Nach drei richtigen Versuchen gibt es einen Trainingspunkt wie bei den übrigen Übungen.
- Beim Elfmeter blickst du über die Schulter des Schützen. Tippe auf die gewünschte Stelle im Tor oder ziele seitlich mit dem linken Stick und dosiere die Kraft mit der Schusstaste.
- Nach zwei Tricks startet ein kurzer Tipp auf Schuss den Seitfallzieher, nach drei den Fallrückzieher. Beim selbst hochgelegten Ball kannst du kurz vor dem Kontakt ein zweites Mal auf Schuss tippen. Warte dafür auf das grüne „JETZT!“. Das Timing zählt nur einmal. Perfekter Kontakt erhöht das Tempo um 16 Prozent. Ohne Bonus bleibt der normale Abschluss erhalten. Das funktioniert auch nach dem Jonglieren.
- Im 3+1 hält ein Mitspieler die Tiefe, der andere bietet sich für einen Rückpass an. Sprint und Pass leiten den Doppelpass ein. Tippe während eines eigenen Passes auf „Direkt“, um beim Eintreffen abzuschließen. Bei einer abgefangenen Vorlage entfällt der Schuss.
- Comic-Schatten auf den Figuren, unterschiedliche Glanzwerte für Stoff, Schuhe und Schmuck sowie eine vom Schusstempo abhängige Welle im Tornetz. Bei Flanken orientieren sich Stirn und Spann am Kontaktpunkt. Beim Landen gehen die Spieler in die Knie und stützen sich je nach Abschluss mit den Armen ab.
- Übersteiger, Elastico, Roulette und weitere Finten führen den Ball über eigene Bewegungsbahnen. Ab dem zweiten verbundenen Trick bekommst du beim Herauslaufen einen kurzen Antrittsbonus. Typabhängige Jubel, Schusseffekte, Paraden, Schulterduelle und die Reaktionen der Fans wurden überarbeitet.

## Dribbling, Einwürfe und Spielerwechsel in 0.18.0

- Auf Rasen und Asche können Ballführende die Seiten- und Torlinien überdribbeln. Der letzte Kontakt entscheidet über den Einwurf, Abstoß oder die Ecke. In der Halle und im Käfig bleibt die Bande aktiv.
- Beim Einwurf sind die beiden Mitspieler direkt über „Kurz“ und „Flanke“ anwählbar. Der Einwerfer dreht sich zum Ziel. Ein gehaltener Stick steuert den Empfänger erst nach der Annahme. Der Ball bleibt im Flug abfangbar.
- Im 3+1 lässt sich der Spielerwechsel unter „Spieleinstellungen“ und in der Pause ändern. „Unterstützt“ ist die bisherige Hilfe bei großen Abständen. „Automatisch“ wählt in der Defensive und bei freien Bällen einen deutlich näheren, einsatzfähigen Feldspieler. Manuelles Umschalten hat kurz Vorrang. „Manuell“ schaltet die defensive Hilfe ab. Bei eigenem Ballbesitz bleibt in allen drei Modi der Ballführende bzw. Passempfänger aktiv.

## Anlauf und Ballkontakt in 0.17.0

- „Schnelles Spiel“ öffnet die Wahl zwischen 3+1 und 1vs1. Danach lassen sich Platz und Steuerung auswählen. Die weiteren Optionen stehen unter „Spieleinstellungen“. „Zurück“ führt jeweils einen Schritt zurück.
- Beim Aus bleibt der Ball zunächst in Bewegung. Eine Comicblende überspringt die Aufstellung. Einwerfer heben den Ball auf, Schützen nehmen Anlauf. Im 1vs1 beginnt auch der Einkick am Boden. Die Spieluhr pausiert während dieser Unterbrechung.
- Beim Schuss sind Ausholen, Ballkontakt und Ausschwingen getrennt. Bis zum Kontakt kann ein Verteidiger den Ball erobern. Die Schussrichtung wird beim Loslassen festgelegt. Die Flugbahn bleibt frei.

## Street in 0.16.1

- Im Hauptmenü jongliert dein Spieler. Tippe auf die Figur für einen Lupfer. Ohne WebGL bleibt die Illustration sichtbar.
- Pro-Steuerung mit zwei Sticks in 1vs1 und 3+1. Rechts kurz ausschlagen und in die Mitte zurückkehren. ↑ spielt den Rainbow, ↓ zieht den Ball zurück, ← oder → spielt den Elastico. Ein durchgezogener Halbkreis dreht eine Roulette.
- Zwei schnelle Bewegungen mit Rückkehr zur Mitte starten einen eigenen Trick. ↑ ↑ lupft den Ball, ↓ ↑ tunnelt einen Gegner in der Laufbahn, ← → oder → ← löst den doppelten Übersteiger aus. Für eine längere Trickkette erst den ersten Trick beginnen lassen.
- Den rechten Stick in eine Richtung halten zum Jonglieren. Wenn der Ball in der Luft ist, mit links zielen und SCHUSS drücken. Ab dem dritten Ballkontakt ist ein Fallrückzieher möglich. Loslassen beendet den laufenden Bogen. Ein Verteidiger kann den herabfallenden Ball wegspitzeln.
- Bei abrupten Sprintwenden rollt der letzte Kontakt weiter. Auf Asche brauchen Richtungswechsel etwas mehr Platz als in der Halle. Gegner können bei einem verpassten Zugriff ins Stolpern kommen.

## Showtime in 0.15.1

- Bei eigener Ecke oder eigenem Abstoß kannst du auch direkt auf die beschriftete Anspielstation tippen. Mit „Weiter“ geht es nach einem Tor sofort zum nächsten Anstoß.

- Auf Rasen und Asche entscheidet im Toraus die letzte Berührung. Im 3+1 führt der Torwart den Abstoß aus. PASS spielt kurz, SCHUSS spielt lang. Nach einer Abwehr ins eigene Toraus gibt es eine Ecke. PASS spielt kurz, SCHUSS flankt. Im 1vs1 eröffnet der einzige Spieler nach kurzem Anlauf. Halle und Käfig behalten ihre Banden.
- Im Duell SCHUSS halten und FINTE drücken (Tastatur Leertaste halten und X drücken). Mit dem linken Stick ausweichen. Wer dieselbe Finte kurz danach wiederholt, riskiert, dass der Verteidiger stehen bleibt.
- Bei mindestens 90 Punkten POWER oder STYLE für den Spezialschuss laden. Im Schusstraining bis zum Anschlag halten. Der Allrounder spielt einen Aufsetzer, der Techniker einen Bogen, der Sprinter einen flachen Blitz, der Abwehrchef einen steil fallenden Ball und der Torjäger einen Flatterball. Vorschau, Torwart und Ball nutzen dieselbe Physik. Die Richtung bleibt frei.
- Die Figuren federn Zuspiele ab, setzen bei Richtungswechseln den Fuß auf und rollen nach Grätschen über die Hüfte. Neue Trikots, Mimik und Fanfahnen, eine bewegte Wiederholung bis ins Netz und der Knierutscher der Nummer 10 ergänzen den Comicstil.

## Freies Zielen und Antritt in 0.14.0

- SCHUSS halten und mit dem linken Stick in die gewünschte Richtung zielen. Ohne Richtung gilt die Blickrichtung. Während des Ladens drehen A/D im Torblick und W/S in der Seitenansicht die Schussrichtung. Die Vorschau berücksichtigt Ballhöhe, Effet und eine Seitenbande. Grün zeigt auf den Torrahmen, Orange daneben oder darüber. Die Abwehr kann weiterhin eingreifen.
- Der Schuss wird auch bei Kopfbällen und akrobatischen Abschlüssen nicht zwischen die Pfosten gezogen. Den linken Stick beim Auswählen des Abschlusses ausrichten. Aus Eckpositionen ist auch ein Schuss ins Seitenaus möglich.
- SPRINT halten. Am Ball geht es ohne Stick in Blickrichtung los. Schon ein halber Ausschlag wählt die Richtung mit voller Sprintgeschwindigkeit. Die türkise Taste und der Balken zeigen Sprint und verbleibende Kraft. Loslassen zum Erholen.
- Menümusik ist ausschließlich im Menü aktiv. Bei Spielen und Übungen sind Platzgeräusche, Anfeuern, Applaus und Torjubel zu hören. Die Pause schaltet die Kulisse stumm.
- Eine Ballannahme löscht die Flugspur. In der 3D-Ansicht wird sie nur für freie Bälle und Wiederholungen gezeichnet.

## Street-Update 0.13.0

- Im 3+1 auf Rasen und Asche erhält das Team, das den Ball zuletzt nicht berührt hat, einen Einwurf an der Seitenlinie. FLANKE (X) wirft hoch, KURZ (Leertaste) zum nahen Mitspieler. Am Flügel im letzten Drittel genügt ein Tipp auf FLANKE. In der Mitte PASS halten.
- In Halle und Käfig im 1 gegen 1 zur Bande lenken und BANDE (X) für den Selbstpass antippen. Sprint + Schuss zur Bande für den indirekten Abschluss. Der kurze Schuss reicht für den Nahbereich. Aus der Distanz etwa eine Viertelsekunde laden und sauber stehen.
- Bei zwei Sticks übernimmt der rechte Stick Tricks und Luftabschlüsse. In der Abwehr bleibt Block oder Rempeln erreichbar.
- Grafik im Menü wählen. Direkt nutzt Kantenglättung über den WebGL-Kontext und Materialkarten für den Untergrund. Kino ergänzt auf Geräten mit WebGL 2 und Float-Farbpuffern ein prozedurales HDR-Panorama, gefilterte Umgebungsreflexionen, zeitliche Kantenglättung, kamerabasierte Bewegungsunschärfe und Bloom. Auto reduziert bei anhaltend niedriger Bildrate die Nachbearbeitung. Reduzierte Bewegung deaktiviert Kamerawischen und temporale Abtastung.
- Die Musik lässt sich im Menü separat schalten. Der Ton-Schalter im Menü steuert alle Klänge. Die vier Audioclips in `www/js/soundbank.js` wurden für das Spiel erzeugt und lokal bearbeitet.

## Torwart, Zweikämpfe und Spieltempo in 0.12.0

- Unter **Anpfiff → Spieltempo** oder direkt in der Pause stellst du die Geschwindigkeit ein. **Street** (85 %) ist voreingestellt. **Ruhig** (72 %) gibt mehr Zeit zum Reagieren. **Klassisch** (100 %) entspricht dem früheren Grundtempo. Die Einstellung bleibt gespeichert und gilt auch in der Liga. Trainingsrekorde und Zwischensequenzen behalten ihr bisheriges Tempo.
- Im 1 gegen 1 zeigt eine gepunktete Linie die angepeilte Ecke. Stelle dich zwischen Gegner und Tor und tippe bei der Schusswarnung auf **BLOCK**. Ohne Stickeingabe macht dein Spieler einen Schritt zur Linie. Mit dem linken Stick bestimmst du die Richtung selbst. Ein früher Block ohne Warnung bleibt kurz. Mit **JAGEN** und losgelassenem Stick läufst du dem Ballführer entgegen. Rücke zum Ball seitlich auf.
- Beim Grätschen zählt der Anlauf in Rutschrichtung. Auf dem Hallenboden rutschst du weiter als auf Rasen, im Käfig oder auf Asche. Der Ball muss flach genug sein. Wer am Gegner vorbeirutscht, kann den Ball hinter sich nicht mit der Grätsche holen.
- Im 3+1 decken die Feldspieler unterschiedliche Anspielstationen. Ballführer suchen unter Druck eine freie Passlinie. Die Torhüter setzen vor dem Absprung den Fuß auf und reagieren mit flacher Parade, seitlichem Hechtsprung oder Sprung nach oben. Harte Bälle können zur Seite abprallen. Auch im Schuss-, Elfmeter- und Freistoßtraining bleibt die Parade bis zur Landung sichtbar.

## Trickkombinationen in 0.11.0

- Spiele einen Gegner mit **TRICK** aus. Die Anzeige ×1 öffnet die Kombination. Jede weitere Finte verlängert das Zeitfenster um 1,38 Sekunden ab Ende der Bewegung. Du kannst während einer Finte bereits den nächsten Trick oder einen Abschluss eingeben.
- Noch einmal **TRICK** wechselt automatisch die Finte. Bei **×2** kurz auf **VOLLEY** tippen für einen Seitfallzieher. Oder erst ein drittes Mal **TRICK**, dann bei **×3** auf **FALLRÜCK** tippen. Am PC gehen auch C und die Leertaste. Halten ab 0,32 Sekunden bleibt ein normaler aufgeladener Schuss.
- Im Pro-Modus den rechten Stick nach jeder Bewegung zur Mitte führen. **↓ dann → oder ←** löst einen V-Cut aus. **← dann →** oder die umgekehrte Reihenfolge ergibt einen Doppel-Elastico. Eine Wiederholung derselben Finte verlängert die Kombination nicht.
- Die zweite und dritte Finte bringen 7 und 12 zusätzliche Punkte. Gegner, die noch stolpern, zählen innerhalb einer Kombination nicht erneut als ausgespielt. Pässe, Ballverlust und Zeitablauf beenden die Kombination.
- Beim Abschluss lupft der Spieler sich den Ball selbst vor. Der linke Stick bestimmt beim Antippen die Flugrichtung. Die Abwehr kann den Ball abfangen. Erst der Kontakt in der Luft löst den Schuss aus. Gewöhnliche Flanken und die Trainingsaufgaben behalten ihre Steuerung.

## Ballführung und Zweikämpfe in 0.10.0

- Den linken Stick leicht bewegen, um den Ball eng zu führen. Im Sprint rollt der Ball weiter vor. Beim Abdrehen ohne Sprint wechselt er auf den vom Gegner abgewandten Fuß.
- Der Verteidiger zeigt im 1 gegen 1 vor einem Vorstoß kurz seine Laufrichtung. Er kann die Richtung während des Vorstoßes nicht mehr ändern. Jetzt quer ausweichen oder einen Trick einsetzen. Eine gelungene Finte in diesem Moment gibt zusätzliche 14 Style-Punkte und die nächste Finte ist früher bereit.
- Die Druckanzeige in beiden Spielarten zeigt, wer gerade Zugriff hat. Stellung und Kontaktzeit ersetzen die zufälligen Ballwechsel im 3+1. Bei Schulterkontakt zählen auch Zweikampfstärke und Spielertyp. Wer im Sprint direkt auf den ausgestreckten Fuß zuläuft, riskiert einen freien Ball. Beide Spieler können ihn zurückholen. Rempeln hilft aus seitlicher Position. Ein abgeschirmter Ball ist von hinten schwer erreichbar.
- Auf Mittel und Schwer reagiert der Gegner beim eigenen Anstoß auf direktes Anrennen mit einer Körpertäuschung und unterschiedlichen Laufwegen. Wer den Weg zum Tor zustellt, kann ihn zum Abdrehen zwingen.
- Unter „Team & Spieler“ lässt sich der Spielertyp ändern. Techniker wenden schneller und führen enger, Sprinter legen sich den Ball beim Antritt weiter vor, Abwehrchefs stehen stabiler und Torjäger laden ihren Powerschuss schneller. Die bisherigen Spielstände bleiben erhalten.

## Zwei Sticks und mehr Platz

Im Hauptmenü **Pro · 2 Sticks** einschalten. Links laufen, rechts aus der Mitte schnippen. Der rechte Stick bleibt in beiden Kameraansichten gleich ausgerichtet. Für die nächste Finte den Stick zur Mitte zurückführen. Die orange Tricktaste funktioniert in beiden Modi.

| Rechter Stick | Mit Ball | Nach einer Flanke |
| --- | --- | --- |
| ↑ | Rainbow | Flugkopfball |
| ↖ ↗ | Tunnel | Flugkopfball |
| ← → | Elastico | Seitfallzieher |
| ↙ ↘ | Roulette | Fallrückzieher |
| ↓ | Sohlenzieher | Fallrückzieher |

Beim 3+1 den Pass für eine Flanke halten und loslassen. Im Flug den Abschluss wählen. Die Tasten wechseln auf situationsabhängigen Abschluss (Leertaste), Flugkopfball (Shift), Seitfallzieher (C) und Fallrückzieher (X). Bei der einfachen Steuerung sind alle vier Abschlüsse über diese Tasten verfügbar.

Standard-Gamepads im Browser nutzen die beiden Analogsticks. Die untere Taste passt, die linke schießt, die rechte führt den Trick aus. Die rechte Schultertaste sprintet. Die tatsächliche Unterstützung hängt von Browser und Controller ab.

Alle vier Plätze sind größer. Das Grundtempo außerhalb des Trainings ist um 15 Prozent gesunken. Bei einer Grätsche zählt auch der Kontakt auf dem Rutschweg. Torhüter im 3+1 legen ihre Sprungrichtung vor dem Kontakt fest. Abgewehrte Bälle bleiben spielbar.

## Straßenfußball und Zweikämpfe

- **Trick** ist bei einfacher Steuerung als Taste verfügbar. Stick nach vorn und Trick tunnelt einen nahen Gegner in Laufrichtung. Seitliches Ausweichen löst den Übersteiger aus, Zurückziehen den Sohlenzieher.
- In beiden Formaten warten Spieluhr und KI beim eigenen Anstoß nach der Kamerafahrt auf die erste Bewegung oder Aktion. Das gilt auch nach Gegentoren.
- **1 gegen 1** beginnt auf Abstand. Die KI stellt den Weg zum Tor zu. Wer unter Druck gerät, kann sich herausdrehen oder den Körper zwischen Ball und Gegner bringen. Nach einem Ballverlust Sprint („Jagen“) ohne Richtung halten, um den Gegner zu stellen. „Block“ deckt kurz mehr Raum ab, „Rempeln“ holt den Ball im direkten Kontakt. Die KI kündigt ihren Schuss an.
- **3+1** hat bei einfacher Steuerung eine Taste für Trick und Rempeln neben dem Pass. Pass kurz antippen für ein flaches Zuspiel oder 0,32 Sekunden halten für die Flanke. Während des Fluges wählt die Schusstaste den passenden Abschluss und die Tricktaste einen Seitfallzieher. Ohne Abschluss versucht der Empfänger die Flanke zu kontrollieren.
- Im Torblick kommt die Kamera für Finten näher und zieht sich in der Abwehr zurück. Das Viertel um den Platz hat einen Förderturm, beleuchtete Fenster, Wimpel und einen eigenen Himmel je nach Platz.

## 3D-Match und Bedienung

- Im Torblick führt der Weg nach oben zum gegnerischen Tor. „Seite“ wechselt zur Seitenkamera. Im Querformat zeigt sie das gesamte Feld, im Hochformat folgt sie dem Ball. Im Training bleibt die seitliche Ausrichtung erhalten.
- Auf eine freie Stelle tippen, um dorthin zu laufen. Stick oder Tastatur übernehmen sofort. Ein Tipp auf einen Mitspieler spielt einen Pass in den Lauf oder wechselt in der Defensive die aktive Figur. Mit Ball kann man zum Zielen direkt ins gegnerische Tor tippen.
- Für einen Doppelpass Sprint halten und passen. Der erste Spieler startet nach vorn und bekommt einen türkisen Ring. Für das Rückspiel noch einmal auf dieselbe Taste drücken. Das geht bereits, während der erste Pass unterwegs ist. Ein abgefangener Ball beendet den Laufweg.
- Die Leiste unter „Sprint“ zeigt die Reserve der aktiven Figur. Nach rund drei Sekunden Dauersprint sinkt das Tempo auf Laufgeschwindigkeit. Loslassen lädt die Reserve wieder auf. Das Training bleibt davon ausgenommen.
- Auf Mittel und Schwer merken sich Verteidiger bei wiederholten Finten kurz die Seite und den Trick. Die Reaktion schließt den erwarteten Laufweg. Wechsle die Richtung oder die Aktion, um den Gegner zu überraschen.
- Schuss halten, um den Ball anzuheben. Die Punkte folgen der simulierten Flugbahn bis zur nächsten Begrenzung oder maximal 1,2 Sekunden. Gegner können den Schuss abfangen. Im Pro-Modus beeinflusst seitliches Zielen den Effet. Im Spiel bei „POWER!“ loslassen. Mit mindestens 90 Punkten reichen gut 0,4 Sekunden, sonst rund 0,75 Sekunden.
- Ein naher Verteidiger kann nach Ballverlust automatisch übernehmen. Manuelle Spielerwechsel werden drei Sekunden lang respektiert. Kurze Zuspiele über maximal 52 Einheiten geben nur mit Bandenkontakt einen Kombobonus.
- In „Team & Spieler“ lässt sich die Figur durch Ziehen oder per Knopf drehen. Acht Frisuren stehen zur Auswahl. Die Auswahl wird lokal mit dem Spieler gespeichert.

| Platz | 3+1 in Spieleinheiten | 1 gegen 1 |
| --- | --- | --- |
| Rasen | 1680 × 960 | 1260 × 720 |
| Asche | 1540 × 880 | 1155 × 660 |
| Halle | 1316 × 752 | 987 × 564 |
| Käfig | 1120 × 640 | 840 × 480 |

Die Übungen nutzen weiterhin 870 × 488 Einheiten. Bei fehlendem WebGL steht eine vereinfachte 2D-Ansicht mit den klassischen Bedienelementen bereit. Die direkte Platzsteuerung und die gepunktete Flugbahn erfordern WebGL.

## Neu in 0.7.0
- „Sofort spielen“ startet die aktuelle Partie direkt vom Titelbild. Die Pause enthält die Steuerungshilfe.
- Die KI bewertet Passwege, läuft freien Bällen entgegen und berücksichtigt beim Torwart die Flugrichtung. Mitspieler bieten einen offensiven Laufweg und eine Anspielstation für Rückpässe an.
- Gelenke für Knie und Ellenbogen, deutlichere Figurenvarianten und eigener Schatten für die Ballhöhe. Auf dem Startbild ist eine separate, eigens erstellte Illustration zu sehen.
- Freistöße und Elfmeter bleiben am Schusspunkt. Mit dem linken Stick oder beim Laden mit W/S zielen. Geblockte Bälle kehren zum Schusspunkt zurück.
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
Touch: Stick, Sprint, Pass/Wechsel, Schuss/Grätsche; Pro mit zweitem Stick für Tricks.
Tastatur: WASD/Pfeile, Leertaste, X, C, Shift, P/Escape. Querformat empfohlen.
DE/EN direkt im Hauptmenü. Die Browserfassung bietet unbegrenzte Tests und eine reine Demo-Freischaltung ohne Geld. Die App lädt keine Internet-Ressourcen.

## Native Entwicklung
```sh
npm install
npx cordova platform add android@15.0.0
npx cordova build android --debug
# auf einem Mac mit Xcode:
npx cordova platform add ios@8.1.1
npx cordova build ios --debug --emulator
```
App-ID: `de.ascheplatz.app` (vor Store-Anlage bestätigen). Produkt: `de.ascheplatz.app.vollversion`, nicht verbrauchbar, Preis 2,99 €. Native Freischaltung bleibt von Browser-Demo getrennt. Gratis: dauerhaft 3+1 auf Rasen in allen Stufen, Kapitel 1 bis 3, Slalom; je andere Spielart, Platz, Übung und Karriere eine Proberunde. Store-Preisabfrage, Wiederherstellung und Pending-Handling sind im Adapter vorbereitet; kein tatsächlicher Kauf oder Store-Test in diesem Entwicklungsstand.

Die GitHub-Prüfkette testet Engine, Szenegraph, Struktur und Browser und versucht danach einen Android-Debug-Build. APK nur verfügbar, wenn der Workflow erfolgreich ist. Der iOS-Build läuft auf macOS. Signieren und Hochladen erfordern einen manuellen Start. Die Einreichung zur Prüfung erfolgt separat in App Store Connect.

## Qualitätssicherung
```sh
npm test
npx playwright install chromium
node tests/serve.cjs
# zweites Terminal:
npm run test:browser
```
Die Engine-Tests prüfen unter anderem alle 24 Kombinationen aus Spielart, Arena und KI-Stufe, den Abgleich von Zielhilfe und Flugbahn, Treffer am Pfosten, Fortschritt und Training. Der lokale Test des Three.js-Szenegraphen ersetzt den WebGL-Renderer durch eine Testimplementierung. Der separate Browserlauf nutzt WebGL mit Chromium und SwiftShader. Eine Messung auf realen Mobilgeräten und Tests der Store-Anbindung stehen aus.

## Dateien
- `www/js/app.js` – Regelmodell, Menüs, Eingabe, KI und Fortschritt
- `www/js/street-models.js` und `www/js/street-rig.js` – lokale GLB-Daten, Skelett, Frisuren, Comic-Konturen und Tribünen
- `www/js/arena3d.js` – animierte 3D-Arenen und Figuren, Ballspur, Kamera
- `www/js/i18n.js` – DE/EN (Startbildschirm, Menüs, Spielmeldungen)
- `www/js/platform.js` – native Store-Anbindung und lokaler Backup-Adapter
- `www/js/legal.js` – deutsche/englische Rechtstext-Entwürfe auf Basis von KickMind
- `www/js/sfx.js` – optionale Original-Soundeffekte
- `www/vendor/` – lokal gebündeltes Three.js r149 mit MIT-Lizenz
- `SPIELKONZEPT.md` – Produktkonzept inkl. Arcade, Ausbau und Mehrspieler-Idee

## Vor Veröffentlichung
Rechtstexte sind Entwürfe. Bestätigung des Betreibers und Vervollständigung der gesetzlich erforderlichen Angaben, Geräte-/GPU-/Multitouch-Tests, vollständige visuelle Politur, native Kauf- & Wiederherstellungstests, Speicherbackup/Crash-Recovery, App-Store-Signierung, endgültige Lizenz- und Datenschutzprüfung. Lokales Multiplayer-Spiel bleibt geplant; derzeit Einzelspieler. Keine Nutzerkonten, Werbung oder Tracking. Noch kein fertiges Store-Produkt.
