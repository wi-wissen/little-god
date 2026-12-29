# Grundlage für alle Länder

Was Teil A gebaut hat und wie B, C und D es benutzen. Texte ändern nur [dialoge.csv](dialoge.csv) und der Autor: `node scripts/campaign-import.mjs`, dann `node scripts/campaign-texts.mjs`. Ein Test vergleicht jeden Buchstaben.

## Heimkehr 2.0: neue gemeinsame Regeln (28.12.2026)

- **Ein Ausgang genügt.** `quest("q5", evil=way(…))` ohne `good=` ist erlaubt. Hat ein Weg keinen Rat (`.f`, `.r`), steht er nicht im Buch, zählt aber.
- **Neutraler Ausgang:** `way(…, neutral=True)`. Kein `add_alignment` darin, zählt nicht für Flaum oder Ruß und nicht für den Abschied. Gilt für `l3.q4` (nur `evil=`, wegen der Kennung `.b`), beide Wege von `l6.q1` und `l7.q2`.
- **Kein Abschluss:** Fristablauf und Scheitern mit `until=` schließen, die Zeile dazu als eigenes `event` mit `say("l2.q4.b")`.
- **Auftragsbuch** zeigt `.description` von selbst, auch beim Ziel des Landes.
- **Unumkehrbare Taten, Vorschau:**
  - *Ding in der Hand:* Eintrag in `NOTES` (`src/game/notes.js`), der auf `holds` schaut, mit `close: Infinity, mark: 1`. Beispiel: Brennholz in Land 1.
  - *Befehl an die Kreatur:* Eintrag in `FORECASTS` (`src/game/forecast.js`), etwa `FORECASTS.fjell = [(_, { sim, rows, order }) => … { text: 'l3.preview', at: veit }]`. Beim Zeigen mit der Maus steht die Folge schon da, der erste Klick oder Tipp zeigt sie, erst der zweite gibt den Befehl. In der Funktion selbst prüfen, ob alles noch da ist.
  - `text` mit Punkt ist ein ganzer Schlüssel, sonst `note.…`.
- **Landesname und vergangene Zeit** erscheinen beim Beginn von selbst.
- **`speaker.mountain`** steht in Land 7 über jeder Zeile von Tezca, auch nach Miras Frage. Er spricht dort nur diese eine Zeile je Abschied.

**Um den Abschied herum, von selbst:**

| Land | vorher | nachher |
|---|---|---|
| 1 | | `l1.depart1`, `l1.missed` nur ohne Lektion, `l1.depart2` |
| 3 | | `l3.window1–4` |
| 4 | | `l4.horn1–3`, `l4.voyage1–2` nur mit Merkmal `friend` |
| 5 | `l5.draw1–2` nur nach `q5.b` | |
| 7 | | `l7.mistake`, `l7.heard` |



## Was sich an den Gesprächen geändert hat

- **Nur Abschied und Ende halten das Spiel an.** Der Anfang jedes Landes (`lN.in…`) und alles, was ihr mit `scene("l5.beispiel")` spielt, läuft als Gespräch neben dem Spiel. Die Hand ist vom ersten Augenblick an frei.
- **Zeilen gehen von selbst weiter,** sobald man sie lesen konnte. „Weiter“ geht schneller, „Überspringen“ verwirft den Rest dieses Gesprächs. Ein offener Lernschritt bleibt stehen, bis er erledigt ist. Pause hält auch die Untertitel an.
- **Reihenfolge der Dringlichkeit:** Gefahr (`any.raid`, `any.fire`) und `react(…)` zuerst, die unterbrochene Zeile kommt danach wieder. Tipps, `joke…` und `any.…`, die länger als 30 Sekunden warten, entfallen.
- **Entschiedene Aufträge** nehmen Bitte, Vorschläge und Zusatzantworten (`l6.rako`) aus der Warteschlange.
- **Speichern** sichert die noch ungesagten Zeilen samt Gespräch. Geladen geht es mit der unterbrochenen Zeile weiter. Belohnungen und Ankünfte hängen an den Zeilen von `mission.py` und geschehen nur einmal.

## Befehle für `mission.py`

| Befehl | Wofür |
|---|---|
| `scene("l1.return")` | Alle Zeilen `l1.return1`, `l1.return2` … in der Reihenfolge des Drehbuchs, als ein Gespräch |
| `say("l5.sketch")` | Eine einzelne Zeile |
| `react("l1.lift")` | Eine Zeile zu dem, was die Hand gerade tut. Vor allem anderen |
| `way(…, when=…)` | Solange `when` nicht gilt, schlägt niemand den Weg vor, er steht nicht im Buch und zählt nicht. Gilt es wieder, ist er wieder da |
| `keep("relic:table")` | Ab jetzt bringt das Meer das Ding an die letzte Stelle zurück, an der es an Land abgesetzt wurde |
| `chime()` | Der helle Ton vom Strand (Ereignis `chime`), dazu das kurze Leuchten in Hand und Brust der Kreatur |
| `watching("Ppainter")` | Wahr, wenn die Bildmitte höchstens 25 m vom Ort entfernt ist. Für Einleitungen beim ersten Hinsehen, mit `lasting(watching(…), "2s")` ohne Zufallstreffer |

## Kommt von selbst, bitte nicht noch einmal auslösen

| Nach | folgt |
|---|---|
| `l2.in2` | `l2.answer` |
| `l5.bottle` | `l5.bottle2` |
| `l6.q1.ask` | `l6.rako` |
| jedem Abschied in Land 7 | `l7.mistake`, `l7.heard` |
| Abschieden der Länder 1, 3, 4, 5 | siehe „Heimkehr 2.0“ |

Alle übrigen Antworten löst das Land selbst aus, mit `say(…)` hintereinander. Das dumpfe Aufsetzen des langen Tischs klingt überall gleich und braucht keinen Befehl. Bei Aufträgen spricht nach der Bitte zuerst, auf wen der Spieler bisher öfter gehört hat, sonst Flaum. Das Merkmal heißt `heed` und reist mit.

## Rot, bis das Land gebaut ist

Die Tests „jede Zeile wird gesprochen“ und einzelne alte Abläufe sind rot, bis das jeweilige Land seine neuen Zeilen auslöst.

**Neue Rollen ohne eigenes Modell** (`worshipper`, `seeker`, `shiverer`, `angler`, `sentry`, `neighbour`, `waiter`, `teatime`, `skipper`) haben nur ein gezeichnetes Porträt.
