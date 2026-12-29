# Welten: Dokument, Datei, Prüfsumme

Eine Welt aus dem Editor ist ein **Dokument** (JSON). Weitergegeben wird sie als **Datei** `.littlegod`. Damit zwei Rechner sicher in
derselben Welt spielen, vergleichen sie **Fassung und Prüfsumme**. Code: `src/sim/editor/world.js` (Dokument), `share.js` (Datei,
Prüfsumme), `land.js` (Dokument → Land der Sim), `story.js` (Skript ↔ Bausteine), `storyCheck.js` und `check.js` (Prüfungen).

## 1. Dokument (Fassung 2)

Längen in mm, Winkel in 1/4096 Umdrehung, alles ganzzahlig außer den Lagen in `buildings` (Meter, auf halbe genau).

| Feld | Inhalt | Grenze |
|---|---|---|
| `v` | Fassung des Dokuments, zurzeit 2 | ältere werden beim Lesen gehoben, neuere abgelehnt |
| `name`, `about` | Titel, Beschreibung | 40 / 400 Zeichen |
| `from` | leer oder Kennung unseres Landes, aus dem sie entstand | bringt dessen eingebaute Taten (`deed`) und Balance mit |
| `seed`, `style`, `snow` | Startwert, Aussehen, Schneegrenze | |
| `shapes` | Landformen, aus denen das Gelände entsteht | 200, zusammen 400 Ecken |
| `volcano`, `atmosphere` | Vulkan, Asche am Himmel; sonst `null` | |
| `weather` | Folge aus `kind`, `strength` (0–1000), `seconds`; leer = zufällig | 24 |
| `things` | Städte, Bäume, Felsen, Herden, Fundstücke, Orte, Gäste, Boote, je mit `id`, `kind`, `x`, `z` | 12 Städte, 3 Rivalen, 60 Orte, 20 Gäste, 3000 insgesamt |
| `next` | nächste freie `id` | |
| `story` | Text von `mission.py`, leer = ohne Geschichte (Befehle: `docs/SKRIPTE.md`) | 200 000 Zeichen |
| `ground`, `paint` | Handarbeit am Boden als Unterschied zu `shapes`, Wege; gepackt (`pack.js`) | je 400 000 Zeichen |

Städte tragen außer Volk, Größe und Einwohnern auf Wunsch eigene Pläne: `buildings` (mit Stockwerken und Namen), `walls` mit Tor,
`armies`, `folk` (Figuren), `beast`, `stock`, bei Rivalen `called`, `unlocked`, `mind`, `skill`, `seat`.

Die Landschaft (`style`) gilt für die ganze Welt, unabhängig von den Völkern der einzelnen Städte. In der Savanne (`savanna`) stehen
Schirmakazien und Baobabs über hohem, goldgelbem Gras. Flache Ufer bleiben grün. Steile Hänge zeigen roten Sandstein.
Wer im Editor einen Baum oder Wald als Akazie (`acacia`) oder Baobab (`baobab`) setzt, behält die Baumart auch beim Wechsel der Landschaft.

Das Flusswerkzeug gräbt wahlweise bis unter den Wasserspiegel oder bis zu einem trockenen Sandbett darüber. Bestehende Wasserläufe
bleiben beim Graben eines trockenen Betts erhalten. Die Höhen stehen wie jede andere Bearbeitung in `ground`.

`readWorld(doc)` ist der **einzige** Eingang: Er prüft jedes Feld auf Art und Grenzen, wirft `WorldError` (`damaged`, `newer`, `full`)
und baut die Welt neu auf. Es wird nichts ausgeführt; das Skript läuft erst beim Spielen, in der eigenen Python-Maschine mit ihren
Schrittgrenzen, ohne Zugriff auf Seite, Netz oder Speicher.

## 2. Fassung und Prüfsumme (Mehrspieler)

```js
identityOf(writeWorld(world, grids))  // { format: 2, checksum: '…64 Zeichen…', land: 'own_1a2b3c4d' }
```

- **`format`** ist `v` des Dokuments. Zwei Rechner mit verschiedener höchster Fassung spielen nur, was beide lesen.
- **`checksum`** ist SHA-256, 64 Zeichen klein geschriebenes Hex, über diese Bytes:
  1. das Dokument **ohne** `name` und `about` (Umbenennen ändert das Spiel nicht), aber **mit** `story`, `v` und `seed`;
  2. als JSON ohne Leerzeichen, Schlüssel jedes Objekts aufsteigend nach UTF-16-Einheiten sortiert (`Array.sort()`), Reihenfolge von
     Listen bleibt, Zahlen und Texte wie `JSON.stringify`; fehlende Felder stehen nicht da (kein `null` dafür);
  3. in UTF-8, ohne BOM und ohne Zeilenumbruch am Ende.
- Vergleichswert: Die leere Welt (`emptyWorld()`) hat
  `70ff1a546a70ce7e395db89ede51c414e2cf61341a4b05116c28f1de75000ce5`. Ändert sich dieser Wert im Test, hat sich das Format geändert:
  dann `WORLD_VERSION` erhöhen und eine Migration schreiben.
- **`land`** ist nur die Kennung in `LANDS`; ihre 32 Bit genügen nicht zum Vergleichen.

**Ablauf für die Lobby:**
1. Der Gastgeber schickt `{ format, checksum }` und, wer die Welt nicht hat, die Bytes aus `packWorld({ world, grids })`, ohne Bild rund 5–100 kB.
2. Der Gast liest mit `unpackWorld(bytes)` und vergleicht das `checksum` **des Ergebnisses** mit dem angekündigten. Nie dem Wort des
   Gegenübers glauben: `unpackWorld` rechnet selbst nach.
3. Beide rufen `registerWorld(state.world, state.grids)`, dann `new Sim({ land, seed: state.world.seed, options: { story: 1 } })`; `story` nur, wenn
   die Welt eine hat. Vorher `await loadMachine()`.
4. Sitze stehen in `LANDS[land].seats`: je Gott `{ human, people, mind, skill }`; `human` auch bei Rivalen, deren Platz ein Mensch nehmen darf (`seat: 1`).

**Geschichten zu mehreren:** Jeder Mensch hat eigene Aufträge, Gespräche und Belohnungen, die Welt gibt es einmal (Regel in `docs/SKRIPTE.md`, „Mehrere Spieler“). Der Stand der anderen liegt
freiwillig in `state.sys.goals.seats[<Gott>]` (`rows`, `any`, `spoken`), die Fassung des Spielstands bleibt. Lesen: `questsOf(sim, god)`, `resultOf(sim, god)`; jedes Ereignis der Geschichte trägt `god`.

Texte der Geschichte stehen für beide Sprachen in `LANDS[land].texts` und gehören nicht zum Zustand der Sim. Die Prüfsumme sagt nur,
dass die Welt gleich ist; dass beide dieselbe Spielfassung haben, muss die Lobby getrennt vergleichen.

## 3. Datei `.littlegod`

Ein ZIP mit höchstens drei Einträgen, ohne Ordner, Verschlüsselung oder ZIP64, gespeichert oder „deflate“. Dieselbe Welt ergibt
dieselben Bytes (Datum fest 1.1.1980).

| Eintrag | Inhalt | höchstens (entpackt) |
|---|---|---|
| `littlegod.json` | `format` (Datei, zurzeit 1), `title`, `about`, `author` (nur wenn angegeben, 40 Zeichen), `document` (= `v`), `checksum` | 8 kB |
| `world.json` | das Dokument wie in Abschnitt 1 | 4 MB |
| `picture.jpg` | freiwillig: Bild aus der Darstellung, JPEG, Seiten bis 1280 px | 600 kB |

Die ganze Datei hat höchstens 6 MB. Sie enthält nichts über den Absender außer dem Namen, den er selbst einträgt.

**Prüfung fremder Dateien** (`unpackWorld`), beim ersten Fehler ist Schluss und nichts wird übernommen:
1. Größe der Datei; Zahl und Namen der Einträge, jeder nur einmal.
2. Angekündigte Größe je Eintrag. Entpackt wird in Stücken und abgebrochen, sobald mehr kommt als angekündigt (ZIP-Bomben).
3. Angaben: nur bekannte Felder, richtige Arten, keine Steuer- oder Umkehrzeichen im Namen; Titel, Beschreibung und Fassung wie im Dokument.
4. Prüfsumme nachgerechnet.
5. Dokument durch `readWorld`. Was er zurückschreiben würde, muss der Datei Zeichen für Zeichen gleichen, sonst steht Unbekanntes darin.
6. Bild: Anfang, Ende und Maße eines JPEG. Es wird nur als `<img>` gezeigt.

Fehler: `damaged` (kaputt oder keine Welt), `large`, `newer` (neuere Fassung), `full` (mehr, als hineinpasst). Der Editor zeigt danach
Bild, Titel, Beschreibung und Namen und fragt, ehe er die Welt übernimmt.

## 4. Unsere Länder umbauen

Beim Öffnen kommt alles mit, was das Dokument fassen kann: Gelände, Wege, Städte mit Namen, Plänen, Stockwerken, Mauern, Toren, Truppen und
Figuren, Vulkan, Wetter und `mission.py`; ihre Texte aus der Kampagne werden dabei als `line(…)` ins Skript geschrieben. Zurück bleibt,
was der Spieler aus früheren Ländern mitbrächte. Manche Taten sind Teil des Spiels und keine Skripte: Im Code steht `deed("…")`, sie
wirken weiter, lassen sich aber nur aufrufen, nicht ändern.

## 5. Bausteine

`readStory(text)` zerlegt das Skript in Blöcke, `storyText()` setzt sie zusammen. Unveränderte Blöcke behalten jedes Zeichen, auch
Kommentare und Abstände; geändert wird nur das berührte Argument. Was kein Baustein ist (Funktionen, Schleifen, eigene Namen), bleibt als
ein Codeblock stehen.

Prüfungen vor dem Ausprobieren: Skriptfehler, unbekannte Städte, Orte, Götter, Dinge und Aufträge, Aufträge ohne Bitte, Namen, zweiten Weg
oder Ende, fehlende Texte, unerfüllbare Ziele, Welt ohne Sieg. Fehler sperren das Ausprobieren, Hinweise nicht. „Unerfüllbar“ erkennt nur
Eindeutiges (Dinge, die es nicht gibt, Kreise, Widersprüche), nicht jede unmögliche Aufgabe.

### Beispiele zum Auseinandernehmen

Drei kleine Welten auf der Startseite des Editors (`examples.js`), mit denselben Handgriffen gebaut wie im Editor (`Builder` in `example.js`) und im Test von Testspielern nur mit Befehlen bis zu
jedem Ende gespielt. Reihenfolge = Schwierigkeit.

| Welt | Datei | Für | Zeigt |
|---|---|---|---|
| **Zwei Ufer** | `example.js` | einen | Aufträge mit zwei Wegen, Fundstück, Ereignis, drei Ausklänge; alles Bausteine |
| **Olberts Nickerchen** | `nap.js` | einen | `@every` mit `global` (Laune wird Wetter), `@on("impact", …)` mit Angaben zum Ereignis, `choice()` mit Frist, `wait_until()`, `attack()`, Merker zwischen Funktion und Auftrag. Olbert ist ein Rivale mit eigener KI, Fips entscheidet selbst, wenn niemand antwortet |
| **Ein Stern für alle** | `star.js` | einen bis vier | eigene Aufträge für jeden, ein Ereignis für alle, `each=True`, `god="*"`, ein gemeinsames Ende (`win(god="*")`) und eines für den Einzelnen und seine Verbündeten (`win()`); Plätze für Menschen (`seat: 1`), die sonst der Computer spielt |

Wer eine vierte dazustellt: Datei nach diesem Muster, Zeile in `EXAMPLES`, Texte `<id>.name`, `<id>.about`, `editor.start.<id>.text` in `src/i18n/*/story.js`, Test bis zu jedem Ende.
Fallen, die uns selbst passiert sind: Ein geworfener Fels prallt mehrmals auf, `count("impact", …)` zählt jeden Aufprall (Felsen zählt man über `hit["id"]` oder `near("rock", …)`). Außerhalb des
eigenen Einflusses lässt die Hand Felsen nur fallen, wenn man sie wirft: Sie rollen noch 20 m, eine Kuhle hält sie auf. `attack()` braucht in der Stadt des Angreifers ein Waffenhaus (`armoury`).

## 6. Sätze über das Wetter

In jedem Land, auch in eigenen Welten, sagt ab und zu jemand etwas zum Wetter: Flaum, Ruß, Mira, Oda, und Bero, wenn er da ist. Anlässe sind Regen nach Trockenheit, Trockenheit, Regen, Sturm,
Donner, ein Blitz in einen Baum, Nebel, der erste Schnee und späterer Schnee. Nach jedem Satz sind mindestens 5 min Pause, derselbe Satz kommt frühestens nach 30 min wieder. Während Szenen, Gesprächen
und Kämpfen und nach dem Ende bleibt es still. Ausgewählt wird in der Darstellung aus Takt und Startwert (`src/game/weatherTalk.js`, Texte `src/i18n/*/weather.js`); Sim, Hash und Spielstand wissen
nichts davon. Nach dem Laden sind die letzten Sätze vergessen.
