# Stil

**Zwei gleichwertige Versprechen.** Gut sein fühlt sich fröhlich an, wie ein Nachmittag aus der Kindheit. Böse sein fühlt sich mächtig an:
Pracht, Strenge, Ordnung, Ehrfurcht. Keins ist die Strafe für das andere, sonst hat man keine Wahl.
Maßgeblich sind die Zeichnungen in `scripts/drawings/` (Menschen, Tiere) und die Materialien in `public/textures/`: antike Inselwelt voller
Lebensfreude, im Look eines guten Animationsfilms. Echte Körper und Stoffe, sanft vereinfacht, Augen etwas größer.

## Die drei Zustände

Die Gesinnung verschiebt alles stufenlos (Wert `a` von 0 böse bis 1 gut), nicht nur einen Farbfilter.

| | Gut | Neutral | Böse |
|---|---|---|---|
| Licht | tiefe, goldene Sonne, blauer Himmel | klarer Tag | bleigrauer Himmel, Nieselregen, Nebelschwaden, kaltes Licht |
| Land | sattes Grün, Blumen, wo die Hand war, Schmetterlinge, nach Regen ein Regenbogen | Wiese, Wald | karges Moor: Torftümpel, Heidekraut, Wollgras, krumme kahle Bäume, Dornen, Findlinge mit Flechten |
| Stadt | Girlanden, Blumenkästen, bunte Tücher, Laternen am Abend | heller Stein, Ziegel | gleiche Grundfarben, nass und verwittert, Moos, Eisen, Spitzbögen, steile Türme, durchnässte Banner, trübes Kerzenlicht |
| Menschen | winken, tanzen auf dem Platz, Kinder laufen der Hand nach | arbeiten | knien, ziehen im Gleichschritt mit erhobenen Armen, weichen ehrfürchtig zurück |
| Kreatur | heller Mantel, Blüten im Geweih, aufrechte Ohren | sandfarben | massig, gehörnt, eigene Fellfarbe, nass und dunkel, blassgelbe Schlitzaugen, gemeines Grinsen |
| Hand | warm, goldene Funken | Stein und Haut | grau, Krallen, Eisglanz |

Böse ist bedrohlich, aber nie blutig. Es muss jederzeit gut lesbar bleiben: dunkel heißt Kontrast, nicht Schwarz.

## Formen

- **Proportion:** Menschen mit echten Proportionen, Kopf 6 bis 8 % größer, aus der Nähe mit fein ausgearbeiteten Gesichtern und Mimik
 . Klare Gesten (winken, tragen, beten, jubeln, fliehen); aus Spielhöhe zählt die Silhouette.
- **Bauten:** Grundkörper aus Putz und Naturstein, Ziegeldächer mit gemalter Reihenstruktur, keine exakt geraden Linien. Jede
  Bauart hat eine Silhouette, die man aus 80 m erkennt. Böse Fassung über Formveränderung (Dach streckt sich, Dornen wachsen),
  nicht als zweites Modell.
- **Völker** unterscheiden sich durch Dachform, Leitfarbe und Muster, siehe KAMPAGNE.md.
- **Kreaturen:** Affe, Löwe, Wolf, Kuh, Tiger (eigene Gestaltung). Sie müssen **liebenswert und unverwechselbar** sein;
  gleicher Körper mit anderem Kopf genügt nicht. Jede Art hat eigenen Körperbau, Haltung, Gang, Mimik und Marotten:

| Art | Bau und Gang | Wesen | Marotte |
|---|---|---|---|
| Affe | breit, lange Arme, Knöchelgang, kurze Beine | neugierig, flink im Lernen | untersucht alles, ahmt die Hand nach |
| Löwe | stolze Brust, schmale Hüfte, federnder Gang | eitel, großzügig | schüttelt die Mähne, posiert |
| Wolf | hager, langbeinig, vorgebeugt, meist auf vier Pfoten | treu, wachsam | dreht sich vor dem Schlafen, heult abends |
| Kuh | birnenförmig, schwer, wiegender Schritt | sanft, stur, gutmütig | kaut, wedelt Fliegen weg, setzt sich plump |
| Tiger | lang und geschmeidig, tiefer Schwerpunkt, schleicht | verspielt, eigensinnig | lauert Schafen auf, ohne sie zu fressen |

  Als Jungtier große Augen, großer Kopf, tapsig; ausgewachsen eindrucksvoll. Abnahme je Art durch den Autor.
- **Hand:** schmale Finger mit drei Gliedern, Bronzereif, Haltung je Aktion (offen, greifen, zeigen, streicheln, schlagen).

## Farben

| Rolle | Gut | Böse |
|---|---|---|
| Wiese hell / dunkel | `#8fa845` / `#5d7434` | `#4a3f37` / `#35302c` |
| Sand, Weg | `#d9c393`, `#c4a678` | `#3d332f` |
| Fels, Schnee | `#8a7b6b`, `#f3efe8` | `#262324`, Lava `#d4501c` |
| Putz, Marmor | `#efe3cb`, `#f3ead8` | `#57504c`, `#35302f` |
| Ziegel | `#b8623c` | `#2a2425` |
| Meer | `#2b6f8c` | `#1a1a22` |
| Horizont / Himmel | `#f3cf9e` / `#5f93bb` | `#8a4a34` / `#2b2527` |
| Festfarben | `#ff5d73` `#ffd23f` `#3fa7e0` `#7ccf4f` | – |

**Worum es geht** (Autor, 26.12.2026): Du bist ein Gott und kannst tun, was du willst, gut und böse. Deine Kreatur ist der Spiegel deiner Seele. Flaum und Ruß reden dir ins Gewissen. Götter werden
geboren und vergehen, wenn niemand mehr an sie glaubt. Das ist der Kern für Webseite, Startbild und Texte. Gut und Böse sind Folgen, kein Gestaltungsprinzip: keine Hell-Dunkel-Vergleiche, keine halbierten
Gesichter, keine Vorher-nachher-Bilder.

Das Startbild (seit 29.12.2026) kommt aus dem Spiel: Ein Löwenjunges sitzt abends am Meer und wartet auf seinen Gott. Es ersetzt das in Gut und Böse geteilte Gemälde. Neu aufnehmen:
`node scripts/key/shoot.mjs`, dann `python3 scripts/key/web.py`. Der Himmel bleibt frei für Logo und Knöpfe. Wellen und Mähne bewegt `src/key/alive.js`.

Oberfläche des Spiels, „Marmor und Tinte“: Schrift *Besley* (Titel, Zahlen) und *Figtree* (Text), lokal in `public/fonts/`, beide OFL. Farben aus
dem Logo: Tintenschwarz `#22262c`, Marmor `#fbf9f3`, das warme Gold der Mähne `#eeb34a` nur für die eine Sache, um die es gerade geht, Meerblau für
Wunder, Blaugrün für das Zentrum, Blattgrün für Gutes, Rot nur für Gefahr. Leitgedanke des Autors (26.12.2026): eines Gottes würdig, also Klarheit,
Erhabenheit, Übersicht. Kein Holz, keine Nägel, kein Stoff, kein Braun oder Orange auf Knöpfen und Flächen, keine Kanten, kein Glanz. Was zusammengehört, ist gleich breit
und gleich rund. Zeichen sind gefüllte Formen (`src/ui/art/bodies.js`), Bauten zeigen ihr eigenes Bild (`npm run ui:buildings`, nach Änderungen an Modellen wiederholen).
Der Hauptknopf sagt, was geschieht und kostet („Villa bauen, 320 Holz“). Zwei Seiten, hell und dunkel, mit denselben Namen in `src/styles/main.css`:
wie im Browser, immer hell, immer dunkel oder nach der Tageszeit (`src/ui/side.js`). Gut und Böse zeigen nur die Münze mit der Naht und der Löwe. Wer acht Sekunden nur zusieht,
sieht nur die Welt (`src/ui/quiet.js`, abschaltbar). Logo:
`public/brand/`, auf Bildern und Dunkel `logo.svg`, auf Hell `logo-light.svg`, einfarbig `logo-mono.svg`.
Wenige Elemente, das Meiste erledigt die Hand in der Welt.

## Technik

- **Baukasten `src/render/kit/`**: `merge()` (Teile mit Eckfarben zu einem Netz), `gable()`,
  `rbox()`, `rough()`, `inst()` (Instanzen), `M(gut, böse)` (Material mit zwei Farben), Canvas-Texturen mit festem Seed.
- Die Gesinnung läuft im fertigen Spiel **im Shader** über eine Einflusskarte (Textur, Wert je Ort), weil auf einem Land gute und
  böse Städte nebeneinanderliegen.
- Häuser, Bäume, Menschen, Soldaten werden instanziert. Ziel: unter 250 Zeichenaufrufe, 60 Bilder/s am Desktop, 30 am
  Mittelklasse-Handy. Drei Detailstufen, Grafikstufen niedrig/mittel/hoch.
- Bewegung der Menge im Vertex-Shader (Gliedmaßen als Attribut, Phase je Instanz). Nahe Menschen mit Knochen und Mimik, Kreatur und Hand als
  Knochengruppen mit berechneten Posen und weichen Übergängen.
- Reduzierte Bewegung respektieren, keine schnellen Blitze.

## Gesicht und Gesinnung

- Die Kreatur spiegelt den Spieler. Böse heißt gemein, selbstgefällig und stolz darauf, nie traurig oder leidend.
- Gut ist warm (Abendsonne, Gold). Böse ist nasskaltes Wetter in einem verlassenen, kargen Moor (`scripts/drawings/welt/moor.webp`, im Spiel
  heller als dort): tiefe Wolken, Niesel, Nebel, Torf, Heidekraut, Moos. Kein Blaustich, kein Frost, kein Neon.
- **Häuser behalten ihre Grundfarbe**, nur nass, verwittert und kälter. Farben bleiben unterscheidbar, auch von oben. Wenige Fenster mit schwachem
  Kerzenlicht. Böse Bürger tragen dunkle Nachtfarben, Figuren der Geschichte, Priester und Soldaten Schwarz mit Silber, nie Blau. Kreaturen behalten ihre Fellfarbe, nur nass und dunkel; die Hand bleibt, wie sie ist.
- Tag und Nacht laufen für beide Seiten gleich. Böse ist ein Wetter, keine Tageszeit.
- Ohren werden mit dem Kopf modelliert, tragen Fell und haben eigene Knochen; keine angesetzten Scheiben.
- Augen: Mandelform mit gezeichneten Lidern statt aufgesetzter Kugeln, wenig Weiß, dunkler Rand.
- Brauen sind Fellzeichnung auf einer beweglichen Stirn (`frown`), das Lächeln hebt Wangen und Mundwinkel (`grin`).
- Jede Art wird in Nahaufnahme geprüft: gut, neutral, böse, Brüllen, Scham, Schlaf und als Junges.
