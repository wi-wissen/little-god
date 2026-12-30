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
| Hand | warm, goldene Funken | Stein und Haut | grau, Krallen, kalter Glanz |

Böse ist bedrohlich, aber nie blutig. Es muss jederzeit gut lesbar bleiben: dunkel heißt Kontrast, nicht Schwarz.

## Formen

- **Proportion:** Menschen mit echten Proportionen, Kopf 6 bis 8 % größer, aus der Nähe mit fein ausgearbeiteten Gesichtern und Mimik.
  Klare Gesten (winken, tragen, beten, jubeln, fliehen); aus Spielhöhe zählt die Silhouette.
- **Bauten:** Grundkörper aus Putz und Naturstein, Ziegeldächer mit gemalter Reihenstruktur, keine exakt geraden Linien. Jede
  Bauart hat eine Silhouette, die man aus 80 m erkennt. Böse Fassung über Formveränderung (Dach streckt sich, Dornen wachsen),
  nicht als zweites Modell.
- **Völker** unterscheiden sich durch Dachform, Leitfarbe und Muster. Die vier Völker der Geschichte stehen in KAMPAGNE.md.
  Die Kambari bauen auf denselben Grundstücken mit rotem Lehm. Eine Brüstung um die Dachterrasse, Balkenköpfe,
  cremefarbene Rauten und indigoblaue Sonnensegel bestimmen das Bild. Zwei Bögen tragen die Sonne auf dem Dorfplatz, an Toren
  und auf Schilden. Vorlagen in `scripts/drawings/kambara/`. Die Bilder `round-*` zeigen eine verworfene Studie mit runden Grundrissen.
- **Kreaturen:** Affe, Löwe, Rothirsch, Panda, Pinguin (eigene Gestaltung). Sie müssen **liebenswert und unverwechselbar** sein;
  gleicher Körper mit anderem Kopf genügt nicht. Jede Art hat eigenen Körperbau, Haltung, Gang, Mimik und Marotten:

| Art | Bau und Gang | Wesen | Marotte |
|---|---|---|---|
| Affe | breit, lange Arme, Knöchelgang, kurze Beine | neugierig, flink im Lernen | untersucht alles, ahmt die Hand nach |
| Löwe | stolze Brust, schmale Hüfte, federnder Gang | eitel, großzügig | schüttelt die Mähne, posiert |
| Rothirsch | schlank, erst gefleckt, später mit verzweigtem Geweih | wachsam, scheu | lauscht mit gespitzten Ohren |
| Panda | von klein auf schwarz-weiß, als Junges auf vier Pfoten, als Teenager aufrecht | gemütlich, verfressen | macht eine Esspause |
| Pinguin | robbt als Küken auf dem Bauch, watschelt später auf zwei Füßen | neugierig, stolz | klatscht mit den Flossen |

Der böse Affe fletscht seine normalen Zähne. Die langen Spitzen gehören ausschließlich zur Knochenkette.

Für Gegner und frühere Spielstände bleiben auch diese Modelle erhalten.

| Art | Bau und Gang | Wesen | Marotte |
|---|---|---|---|
| Wolf | hager, langbeinig, vorgebeugt, meist auf vier Pfoten | treu, wachsam | dreht sich vor dem Schlafen, heult abends |
| Kuh | birnenförmig, schwer, wiegender Schritt | sanft, stur, gutmütig | kaut, wedelt Fliegen weg, setzt sich plump |
| Tiger | lang und geschmeidig, tiefer Schwerpunkt, schleicht | verspielt, eigensinnig | lauert Schafen auf, ohne sie zu fressen |

  Als Jungtier große Augen, großer Kopf, tapsig; ausgewachsen eindrucksvoll.
- **Hand:** schmale Finger mit drei Gliedern, Bronzereif, Haltung je Aktion (offen, greifen, zeigen, streicheln, schlagen).

## Worum es geht

Du bist ein Gott und kannst tun, was du willst, gut und böse. Deine Kreatur ist der Spiegel deiner Seele. Flaum und Ruß reden dir ins Gewissen. Götter werden geboren und
vergehen, wenn niemand mehr an sie glaubt. Das ist der Kern für Webseite, Startbild und Texte. Gut und Böse sind dort Folgen, kein Gestaltungsprinzip: keine
Hell-Dunkel-Vergleiche, keine halbierten Gesichter, keine Vorher-nachher-Bilder. Ausnahme ist das Handbuch, das beide Formen zeigen muss.

Das Startbild kommt aus dem Spiel. Neu aufnehmen: `node scripts/key/shoot.mjs`, dann `python3 scripts/key/web.py`. Der Himmel bleibt frei für Logo und Knöpfe.

## Oberfläche: „Marmor und Tinte“

Eines Gottes würdig, also Klarheit, Erhabenheit, Übersicht. Wenige Elemente, das Meiste erledigt die Hand in der Welt.

- **Farben** stehen in `src/styles/main.css`, hell und dunkel mit denselben Namen. Gold nur für die eine Sache, um die es gerade geht, Rot nur für Gefahr, Meerblau für Wunder,
  Blattgrün für Gutes. Festfarben der Welt: `#ff5d73` `#ffd23f` `#3fa7e0` `#7ccf4f`.
- **Flächen** sind flach und ruhig: kein Holz, kein Stoff, kein Braun oder Orange, kein Glanz. Was zusammengehört, ist gleich breit und gleich rund.
- **Schrift:** *Besley* (Titel, Zahlen) und *Figtree* (Text), lokal in `public/fonts/`, beide OFL.
- **Zeichen** sind gefüllte Formen (`src/ui/art/bodies.js`), Bauten zeigen ihr eigenes Bild (`npm run ui:buildings`, nach Änderungen an Modellen wiederholen).
- Der Hauptknopf sagt, was geschieht und kostet („Villa bauen, 320 Holz“).
- **Logo** in `public/brand/`: auf Bildern und Dunkel `logo.svg`, auf Hell `logo-light.svg`, einfarbig `logo-mono.svg`.

## Technik

Zahlen sind Zielwerte; feste Grenzen stehen in den Tests.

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
- Gut ist warm (Abendsonne, Gold). Böse ist nasskaltes Wetter in einem kargen Moor (`scripts/drawings/welt/moor.webp`, im Spiel heller als dort), ohne Blaustich, Frost und Neon.
  Es ist ein Wetter, keine Tageszeit: Tag und Nacht laufen für beide Seiten gleich.
- **Alles behält seine Grundfarbe** und bleibt auch von oben unterscheidbar: Häuser und Fell werden nur nass, verwittert und kälter. Böse Bürger tragen dunkle Nachtfarben,
  Figuren der Geschichte, Priester und Soldaten Schwarz mit Silber.
- Ohren, Augen und Brauen gehören zum Kopf und bewegen sich mit ihm, nichts wirkt angesetzt. Wie man sie baut: `scripts/creatures/README.md`.
