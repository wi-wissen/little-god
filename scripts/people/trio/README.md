# Versuch mit drei Fernmodellen

Die [Vorgehensweise](../../../docs/vorgehen/fernstufen.md) erklärt die gestalterischen Entscheidungen. Diese Anleitung reproduziert den Versuch im Projekt `wi-wissen/little-god`. Ausgangspunkt war `6907d4e` mit dem lokalen Oda-Versuch `52eb37a`. Die drei hier verwendeten Personen sind auf beiden Ständen gleich. Die Versuchsskripte schreiben ausschließlich nach `scripts/people/work/` und an den angegebenen Ausgabeort. Die Anwendung lädt die Varianten nicht.

## Ausführen

Im Projektstamm mit Node 24, den Abhängigkeiten aus `npm ci`, Blender 4.3.2, Python 3 mit Pillow, ImageMagick 6 mit WebP, TextureCraft CLI 0.7.4 und Chromium getestet. Die Umgebungsvariablen können auf andere Installationspfade zeigen. Wer die fertigen Versuchsdaten aus dem Archiv in einem frischen Klon in die gleichnamigen Verzeichnisse entpackt, kann direkt ab der Prüfung mit Node und Chromium einsteigen.

```sh
export TC=/workspace/scratch/texturecraft-cli
export CHROMIUM=/usr/bin/chromium
bash scripts/people/trio/run.sh

node scripts/people/trio/check.mjs
node scripts/people/trio/capture.mjs
node scripts/people/trio/capture.mjs scripts/people/work/trio/shots walk
node scripts/people/trio/report.mjs
```

Der letzte Befehl erzeugt `scripts/people/work/trio/shots/Vergleich.html`. Die Datei enthält alle Bilder und kann offline geöffnet werden. Für einzelne Korrekturen genügt zum Beispiel `bash scripts/people/trio/run.sh priestess` vor der Prüfung. Die beiden anderen Modelle müssen für den Vergleich schon vorliegen.

## Was welcher Schritt macht

1. `source.mjs` richtet die Person über die vorhandene Funktion `surface` auf und liest ihre Teilnetze aus. `profiles.mjs` beschreibt die Grenzen in Metern sowie die Teilbudgets. Der Kopf bekommt den Rest des Budgets.
2. `bake.mjs` und `head.mjs` tasten die Oberfläche mit den vorhandenen Projektfarben ab. Sie erzeugen die Farbkarte für beide Zustände und eine neue Hülle für den Kopf. Die Quelldateien für Stoff, Haut und Haar bleiben unverändert.
3. `reduce.py` vereinfacht die Teilnetze mit Blender. Für die Zöpfe dienen Querschnitte der ursprünglichen Geometrie als Vorlage. Die Ärmel übernehmen Gewichte der Armknochen. Andere Gelenke nutzen vereinfachte Zuordnungen. Die Befestigungen von Schwert und Schild müssen noch im Kampf getestet werden.
4. `unwrap.py` erzeugt die UV-Koordinaten der 3.000er-Stufe für TextureCraft. `occlusion.mjs` startet dessen lokalen MCP-Prozess, begrenzt Lese- und Schreibzugriff auf das Verzeichnis der Figur und berechnet die Karten auf der CPU. `pack.mjs` verwendet nur die Umgebungsverdeckung und packt beide Modelle in das Fernformat.
5. `check.mjs` liest die sechs gepackten Modelle und die zugehörigen Ausgangsdaten erneut. Es prüft Namen, Indizes, Budgets, endliche Werte, Farbdaten, Materialgruppen und die WebP-Maße.
6. `capture.mjs`, `stage.js` und `preview.js` laden den Figurenrenderer in Chromium mit SwiftShader. Für den Jungen gibt es nur in dieser Testseite einen festen Namen. Dieselben drei Modellkennungen werden vor dem Vergleich geprüft. Die Varianten teilen sich je Stufe einen Zeichenaufruf. Die 3.000er-Stufe wird nur für die 20-m-Probe eingesetzt. Die Umschaltung ist noch keine eigene Detailstufe im Spiel. Der Gehtest speichert 36 Bildpaare je Budget und zählt in einem zusätzlichen Durchgang die Kosten bei 20 Personen in 60 m Entfernung.

## Eine vierte Figur vorbereiten

Zuerst ein passendes Profil mit eigener Modellkennung anlegen und die von `source.mjs` ausgegebenen Maße prüfen. Projektion, Materialnamen und Anteile anpassen, dann nur diese Figur bauen. Die Testseite ist ausdrücklich auf drei Plätze zugeschnitten. Für eine andere Dreiergruppe müssen auch die Besetzung in `stage.js`, die drei Profile und die Beschriftung in `report.html` zusammenpassen. Für die Serienproduktion braucht es noch eine allgemeine Zuordnung von Figuren und Texturplätzen.

Die vollständigen Arbeitsdaten einer Figur lassen sich jederzeit neu erzeugen. Das mitgelieferte Archiv enthält für den direkten Wiedereinstieg die beiden Modelle als Binärdatei und JSON sowie die kleine Farbkarte. Die Quelldaten des Spiels und die Werkzeuge stammen aus dem Projekt bzw. der lokalen Installation.
