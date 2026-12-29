# Kambara

## Aus dem Spiel

Der Dorfplatz, der Tempel und die Truppen auf dem Testland `city`. Jede Reihe zeigt denselben Standort von links nach rechts bei guter, neutraler und böser Gesinnung. Die Kamera, die Tageszeit und die Aufstellung bleiben gleich. Die Gesinnung geht im Spiel stufenlos von einem Ende zum anderen über.

![Dorfplatz, Tempel und Truppen in drei Gesinnungen](in-game.webp)

## Alle fünf Völker im Vergleich

Die Figuren stehen bei gleichem Licht vor der Spielkamera. Die vier Spalten zeigen die Darstellung von der Nähe bis zur kleinsten Fernstufe. Bei den Villen im Handbuch sieht man den gemeinsamen Grundriss und die verschiedenen Dächer.

![Fünf Figurengruppen aus vier Kameradistanzen](comparison.webp)

| Lindra | Fjell | Seidin | Ascheleute | Kambari |
| --- | --- | --- | --- | --- |
| ![Ziegel](../../../public/site/heft-villa-good-640.webp) | ![Gras](../../../public/site/heft-villa-fjell-640.webp) | ![Schwung](../../../public/site/heft-villa-seidin-640.webp) | ![Stufen](../../../public/site/heft-villa-ash-640.webp) | ![Dachterrasse](../../../public/site/heft-villa-kambara-640.webp) |

## Aufnahmen wiederholen

Mit den Abhängigkeiten des Spiels und Chromium für Playwright im Projektverzeichnis ausführen. Für die Stadt ist die mittlere Grafikstufe voreingestellt. `QUALITY` und `STYLE` wählen eine andere Stufe oder Landschaft.

```sh
node scripts/look/kambara.mjs shots/kambara town,temple,army
node scripts/look/kambara.mjs shots/kambara skyline,university,homes
node scripts/people/far-review.mjs shots/people/kambara high village kambara
```

## Entwürfe

[Menschen](people.webp) · [Militär](army.webp) · [Architektur](architecture.webp) · [Stadt](city.webp) · [Nara](nara.webp) · [Übergabe für die Kampagne](../../../docs/KAMBARA.md)

Die [Rundbauten](round-study.webp) und die [Stadt mit Rundbauten](round-city-study.webp) waren Zwischenstudien. Die Umsetzung übernimmt die Grundstücke und geraden Ecken des gemeinsamen Baukastens.
