# Ruß in Nahaufnahme

Die Filmversion ist ein lokaler Prototyp für stehende bzw. schwebende Dialogposen. Sie wird nur beim expliziten Laden von `src/render/models/russFilm.js` auf der höchsten Detailstufe von Ruß gebaut.

```js
const film = await import('./russFilm.js');
const model = createAdvisor('russ', parts, pictures, { film });
```

Der Kopf, die Mimik und die Gelenke kommen aus dem bisherigen Modell. Der neue Körper verwendet dasselbe Skelett. Die Kleidung entsteht im Binderaum des Skeletts, damit Nähte und Materialstruktur bei Bewegung am Stoff bleiben. Die Hand am Gürtel erhält beim Übergang in die Hüftpose eine kleine Positionskorrektur. Die Sprechbewegung ist in beiden Vergleichsmodellen auf dem Stand des Kiefer-Fixes.

## Reproduzierbarer Vergleich

Im Projektverzeichnis mit installierten Abhängigkeiten und Playwright Chromium ausführen. Für ein abweichendes Chromium kann die Umgebungsvariable `CHROMIUM` den absoluten Programmpfad enthalten.

```sh
node scripts/people/russ-film/body.mjs /tmp/russ 1 5
node scripts/people/russ-film/board.mjs /tmp/russ /tmp/russ/vergleich.jpg
npx vitest run tests/render/advisors.test.js tests/render/russFilm.test.js
```

Serie 1 enthält je zwei identische Zeitpunkte mit ruhiger und fröhlicher Mimik. Serie 5 prüft die ausgestreckte Hand und den besorgten Ausdruck. Die Kamera rendert Ausschnitte eines Bildes mit 3840 × 2160 Pixeln. Der Abstand wird vor dem Rendern anhand der sichtbaren Höhe eingestellt. Das Vergleichsbild übernimmt die Pixel unverändert und prüft bei jedem Modell, dass es genau 1080 Pixel hoch ist.

Für die Sichtprüfung auf Finger am Gürtel, geschlossene Handgelenke, den Übergang von Hals zu Kragen, den Schlüssel vor dem Rock und die Kontur der gebeugten Knie achten. Für weitere Figuren zuerst die kritischen Posen auswählen, dann nur die dabei sichtbaren Teile überarbeiten. Sitzposen, Bewegungsübergänge und die Leistung auf Zielgeräten vor einer Integration gesondert prüfen.
