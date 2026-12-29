# Code, Simulation, Oberfläche, Mehrspieler, Zusammenführen

Reines JavaScript mit JSDoc, Vite, Vue (Options API), Three.js, Vitest, Playwright. Keine weitere Technik nötig, alles läuft lokal.

## Reihenfolge
1. **Simulation ohne Bild.** `src/sim` kennt kein DOM und kein Three.js: ganze Zahlen, fester Takt von 100 ms, eigener Zufall, einzige Eingabe sind Befehle (`commands`).
   Daraus fallen später fast umsonst ab: Spielstände, Tests, Computergegner, Ausgleich, Mehrspieler. Nachträglich geht es kaum.
2. **Ein Land mit einfachen Formen** ganz spielbar machen, dann erst schöne Modelle. Die Modelle liegen hinter Funktionen (`building(kind, …)`), so lassen sie sich tauschen.
3. **Je Etappe:** Schnittstellen festlegen und committen → 3 bis 5 KI-Agenten mit eigenen Dateien → zusammenführen → alles prüfen → aufschreiben, was gilt.
4. **Oberfläche** liest nur aus der Sim und schickt Befehle. Erst wenn sie steht, das Logo; aus dem Logo dann die Farben der Bedienung.
5. **Mehrspieler zuletzt,** aber die Regeln aus Punkt 1 von Anfang an.

Fertig ist eine Etappe, wenn ein Skript sie gut **und** böse gewinnt, Speichern und Laden denselben Hash ergibt und jemand die Bilder wirklich angesehen hat.

## Die Simulation
- **Werte nur in `src/sim/data/`,** Regeln in `docs/SPIELREGELN.md`. Tabelle und Daten immer im selben Commit ändern.
- **`hash()` über den ganzen Zustand** ist das wichtigste Werkzeug. `node scripts/same.mjs` zeigt, ob ein Umbau das Verhalten verändert hat.
- **Computer spielt gegen Computer:** `npm run balance` für den Ausgleich, `npm run campaign` für die Gewinnbarkeit aller Länder. 500-fache Echtzeit, also Dutzende Partien in Minuten.
  Jede Auswahl im Menü (Größe, Art, Stärke) einmal durchspielen: Bei uns hatte eine unbemerkt keine Wirkung.
- **Spielstände tragen eine Version.** Neue Felder sind freiwillig oder bekommen eine Migration, belegt mit einem echten alten Stand.
- **Fremde Daten sind feindlich:** Spielstände und Welten zufällig verbiegen (`tests/net/state.test.js`) und zeigen, dass sie abgelehnt werden oder laufen, aber nie hängen.

## Mehrspieler im Gleichschritt
- Alle rechnen dieselbe Sim, über das Netz gehen nur Befehle. Unter 5 kB je Sekunde und Spieler, auch bei Tausenden Einwohnern.
- Der Server (`game-rooms`, ein eigenes Projekt) kennt kein Spiel: Räume, Reihenfolge, Uhr. Darum taugt er für jedes weitere Spiel. Neues Spiel heißt: ein Eintrag in seiner Konfiguration.
- **Erst im Trockenen beweisen:** `scripts/net/games.mjs` spielt ganze Partien mit erfundenen schlechten Leitungen, Abbrüchen und Tricksereien und vergleicht die Hashes. Danach erst Browser.
- Ohne eingetragene Serveradresse zeigt das Spiel keinen Mehrspieler. Nichts ausgrauen.

## Prüfen
- `npm run check` = Unit-Tests, Build, Browser. In Teilen und zugleich laufen lassen, aber nie Teile weglassen.
- **Logik mit Node, nicht im Browser.** Browser nur für das, was man sieht und antippt, je Etappe eine Spec, Desktop und Handy.
- **Zwei Warteschlangen** für Browser und schwere Läufe, sobald mehrere Agenten arbeiten. Ohne sie scheitern Tests an der Zeit statt am Fehler.
- Zeitgrenzen in Rechenzeit messen (`process.cpuUsage`), nicht in Uhrzeit.
- Ein roter Test wird verstanden, nicht wiederholt, bis er grün ist: allein laufen lassen, Ursache nennen, dann beheben.
- **Bilder ansehen.** Grüne Tests sagen nichts darüber, ob eine Hand richtig sitzt.
- Ohne Grafikkarte keine Aussage über Bildrate; Dreiecke, Zeichenaufrufe und Megabyte zählen und auf echten Geräten nachmessen.

## Agenten führen
- **Auftrag als Datei** mit Ziel, eigenen und fremden Dateien, Abnahme, was nicht geht. Entscheidungen wörtlich hinein.
- Eigener Arbeitsordner je Agent (`git worktree`). Pakete nur an einer Stelle installieren: `npm install` im Hauptordner entfernt, was andere Zweige noch brauchen.
- Bericht in höchstens zwölf Zeilen: Commit, Beleg, **was nicht geprüft ist**, Schwächen. Das Letzte ist das Wertvollste.
- Schnittstellen zuerst und schriftlich (`src/net/README.md`), dann können drei Agenten gleichzeitig an derselben Sache bauen.
- Zusammenführen oft und klein. Gemergt wird erst nach Ansehen, gepusht erst nach allen Prüfungen.

## Unverändert mitnehmen
`src/sim/rng.js`, `hash.js`, `serialize.js` (Muster), `src/net/` samt `scripts/net/`, `src/i18n/` (je Bereich eine Datei, Test auf fehlende Texte), `src/brand.js`
(Name steht nur dort), `scripts/check.mjs`, Playwright- und Vitest-Einstellungen.
