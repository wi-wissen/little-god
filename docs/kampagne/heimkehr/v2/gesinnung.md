# Gesinnung: Punkte je Ausgang

Die Zahl steht im Skript in `add_alignment(…)`, in Prozentpunkten. Im Spiel gemessen am 29.12.2026, siehe unten.

| Land | Auftrag | gut | böse |
|---|---|---|---|
| 1 | Holz: ohne Diebstahl fertig / erster privater Stapel genommen | +6 | −18 |
| 1 | Haus: ohne Erntekolonne fertig / ganze Kolonne abgezogen | +6 | −12 |
| 1 | q1 Dach | +12 | – |
| 1 | q2 Backplatte | +12 | – |
| 1 | q3 Suppe: eigene Schale / Reiseration | +12 | −20 |
| 2 | q1 Schild: auf halbem Weg / Standgeld | +6 | −10 |
| 2 | q2 Rede | +6 | – |
| 2 | q3 Bank | +6 | – |
| 2 | q4 Brand gelöscht (Haus verloren: 0) | +6 | – |
| 2 | q5 Falsches Pfund, beim ersten betrogenen Kauf | – | −14 |
| 3 | q1 Echo | +5 | – |
| 3 | q2 Schnee | +5 | – |
| 3 | q3 Grit: Lehre / Muster | +5 | −10 |
| 3 | q4 Trommel (Gelegenheit) | 0 | 0 |
| 3 | q5 Veit | – | −15 |
| 4 | q1 Ring: Freundschaft / Erpressung | +6 | −12 |
| 4 | q2 Botin: gewarnt / abgefangen | +5 | −8 |
| 4 | q3 Quelle | +5 | – |
| 4 | q4 Brot | +5 | – |
| 4 | q5 Schnalle | – | −10 |
| 5 | q1 Maler: gedeckt / bloßgestellt | +5 | −8 |
| 5 | q2 Theater: Gastspiel / abgeworben | +5 | −6 |
| 5 | q3 Spiegel: zurückgegeben / umgeleitet | +5 | −10 |
| 5 | q4 Wiese | +5 | – |
| 5 | q5 Lose, beim Tausch | – | −8 |
| 6 | q1 Baupläne (Gelegenheit) | 0 | 0 |
| 6 | q2 Bo: aufgenommen / verraten, beim Abflug des Falken (abgewiesen: 0) | +6 | −15 |
| 6 | q3 Fähre | +5 | – |
| 6 | q4 Brunnen | +5 | – |
| 7 | q1 Schacht: gesichert / Ausbruch | +5 | −12 |
| 7 | q2 Kiste (Gelegenheit) | 0 | 0 |
| 7 | q3 Ernte | +5 | – |
| 7 | q4 Poks Küche | +5 | – |
| 7 | q5 Erzboot | – | −15 |
| 8 | q1 Markt | +5 | – |
| 8 | q2 Stein: entlastet / herausgezogen | +6 | −15 |
| 8 | q3 Leiter | +5 | – |
| 8 | q4 Haus | +5 | – |
| 8 | q5 Schreiber | – | −10 |
| alle | Kleinigkeiten abseits der Wege (k1, k2) | +1 | −1 |

## Beim Einbau

- **Einmal werten.** Die Punkte stehen nur am Ausgang. Folgen, die das Skript selbst auslöst (Lava, Einsturz, Beben), nicht dem Spieler als Täter zuschreiben, sonst zählen Tote zusätzlich (−0,5 je Mensch).
- **Nichtstun, Fristablauf, Scheitern: 0.**
- **Abschied:** `landSide` nimmt die laufende Gesinnung, ab +35 gut, bis −35 böse, sonst neutral. Ein Land mit eigenen Regeln gibt in seiner `index.js` `more: { farewell: (w, side) => … }` an. Rückgabe `'g'`, `'b'` oder `'n'`, leer heißt: Gesinnung entscheidet. `side` ist das, was die Gesinnung sagt.
  - Land 4: Freundschaft `'g'`, Erpressung `'b'`, offener Ring leer.
  - Land 5: Eroberung `'b'`, friedlich und `side === 'g'` leer, friedlich sonst `'n'`.
- **Zustände in Bedingungen** (`alignment()`) vergleichen Prozent, `alignment() >= 35`.

## Was dabei herauskommen soll

Überschlag mit 2000 gedachten Kampagnen je Spielweise. Der Anteil aus dem Alltag stammt aus vier guten und zwölf bösen Kampagnen.

| Spielweise | nach Land 1 | 2 | 4 | 8 | Ende |
|---|---|---|---|---|---|
| gut, alles erledigt | +48 | +75 | +100 | +100 | gut |
| gut, ein Viertel verpasst | +36, zu zwei Dritteln schon guter Abschied | +57 | +91 | +100 | gut |
| freundlich, aber ohne Aufträge | +1 | +25 | +34 | +47 | gut |
| böse, alles erledigt | −50 | −66 | −100 | −100 | böse |
| böse, ein Viertel verpasst | −38, gut die Hälfte schon böser Abschied | −48 | −84 | −100 | böse |
| böse Aufträge, sonst friedlich | −50 | −54 | −50 | −69 | böse |
| hilft und schadet gleichermaßen | −26 | −16 | −8 | −22 | neutral |
| wählt nach Münzwurf | +11 | +31 | +40 | +41 | halb gut, halb neutral |

## Im Spiel gemessen (29.12.2026, alle acht Länder mit dem neuen Drehbuch)

24 Kampagnen am Stück nach dem Lösungsheft, je vier pro Zeile, alle gewonnen. Gesinnung am Ende des Landes im Mittel:

| Spielweise | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Ende |
|---|---|---|---|---|---|---|---|---|---|
| gut | +48 | +73 | +86 | +100 | +100 | +99 | +94 | +100 | 4 × gut |
| böse | −57 | −77 | −87 | −100 | −100 | −98 | −98 | −100 | 4 × böse |
| abwechselnd, gut zuerst | +48 | +34 | +46 | −3 | +33 | −10 | +24 | −71 | 4 × böse |
| abwechselnd, böse zuerst | −57 | −15 | −23 | +30 | −20 | +26 | −15 | +32 | 4 × neutral |
| vier Länder gut, dann böse | +48 | +73 | +86 | +100 | +54 | +17 | −30 | −100 | 4 × böse |
| vier Länder böse, dann gut | −57 | −77 | −87 | −100 | −24 | +27 | +33 | +53 | 4 × gut |

- In Land 1 kam jedes Mal der passende Abschied.
- Das letzte Land wiegt schwer, vor allem böse: Dort kommen Opfer und Eroberungen zu den Aufträgen dazu.

Minuten in diesen Kampagnen, je zwölf Partien pro Weg, Mittel (längste):

| Land | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| gut | 17 (19) | 43 (57) | 51 (54) | 73 (81) | 77 (90) | 82 (91) | 81 (89) | 80 (92) |
| böse | 16 (18) | 32 (37) | 54 (67) | 58 (65) | 44 (52) | 68 (83) | 68 (75) | 52 (67) |
