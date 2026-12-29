// Words of chapter 2. The shape of the text and what `f` and `p` are: ../kit.js. No number of the game is typed here.

export const de = {
  page: {
    title: 'Hand und Steuerung in {name}: Maus, Finger, Tasten', description: 'Das Handbuch zu {name}, Kapitel 2: greifen, werfen, schöpfen und bauen mit Maus, Finger und Tastatur. Dazu alle Tasten des Spiels in einer Tabelle.',
    h: 'Hand und Steuerung', intro: 'Wie du die Welt bewegst, einen Baum herausziehst und ein Schaf wieder absetzt, ohne es zu werfen.',
  },
  words: (f, p) => ({
    top: { alt: 'Die große Hand hält ein Schaf am Rücken über eine Blumenwiese', caption: 'Das Schaf hat schon Schlimmeres erlebt. Sanft abgesetzt läuft es einfach weiter.' },
    glance: [[f.load, 'Einheiten eines Rohstoffs passen in die Hand'], [`${f.fill} Sekunden`, 'dauert es, sie ganz zu füllen'], [`${f.reach} Sekunden`, 'wirkt sie noch, wenn sie deine Grenze verlässt'], ['4 Striche', 'schnell hin und her schütteln die Hand leer']],
    s: [
      ['Greifen, absetzen, werfen', 'Drei Bewegungen, und nur eine davon tut weh.', `${p.beside(`<p class="first"><strong>Greifen:</strong> Halt die linke Maustaste oder den Finger auf etwas, bis die Hand zupackt. Das dauert keine Viertelsekunde. <strong>Absetzen:</strong> Halt still und lass los, dann senkt sich die Hand und legt das Ding behutsam hin. <strong>Werfen:</strong> Lass mitten in der Bewegung los. Je schneller du ziehst, desto weiter fliegt es, bei ${f.top} Metern in der Sekunde ist Schluss.</p>
<p>Menschen stecken einen kleinen Schubs weg. Schlagen sie mit mehr als etwa ${f.hurt} Kilometern in der Stunde auf, verletzen sie sich, ab rund ${f.dead} ist es tödlich, und das gilt auch für die, auf denen sie landen. Von selbst heilt das nicht, dafür gibt es ein Wunder. Im Meer passiert ihnen nichts: Sie werden an Land gespült und sind nur beleidigt. Ein Fels ist im Wasser allerdings verloren.</p>
<p>Ein Fels taugt überhaupt am besten zum Werfen. Er beschädigt Häuser, reißt Bäume um und pflügt durch Leute, ohne langsamer zu werden.</p>`, p.aside('Was die Hand hebt', `<p>Bäume, Felsen, Stapel, Menschen, Tiere und das Spielzeug der Kreatur, ganz gleich wie schwer.</p><p>Nicht heben lassen sich Häuser, Katapulte, die Kreatur selbst und die Leute deiner Verbündeten.</p>`))}
${p.tip('Bäume und Felsen, die du an fast derselben Stelle wieder hinstellst, gelten als nie berührt. Du darfst also ruhig erst nachsehen, wie sich etwas trägt.')}`],
      ['Schöpfen und gießen', 'Aus der Hand wird eine Schaufel, sobald sie etwas Loses findet.', `<p>Halt sie auf einem Stapel Holz, Nahrung oder Erz, und er rieselt hinein, ${f.load} Einheiten in ${f.fill} Sekunden. Einen kleinen Stapel kannst du auch im Ganzen wegziehen. An einem ausgewachsenen Baum, einem Erzfelsen, einer Mine oder einem erntereifen Feld musst du erst eine Sekunde stillhalten. Ein Ring füllt sich, dann fließt es. Hältst du schon dasselbe in der Hand, geht es sofort.</p>
<p>Zum Ausgießen drückst du auf den Boden. Ein kurzer Tipp lässt nur ein wenig herausrieseln. Weniger als ${f.store} Meter neben dem Lager oder einer Baustelle landet alles dort, wo es gebraucht wird. An Baustellen gehen ${f.waste} Prozent verloren, im Lager nichts. Was einmal im Lager am Dorfplatz ist, kannst du mit der Hand nicht mehr herausholen.</p>
${p.scene('heft-pour', 'Die Hand trägt einen Haufen Korn über ein Feld, an dem Leute arbeiten', 'Eine Ernte in einem Zug. Die Bauern hätten dafür den halben Tag gebraucht, und niemand von ihnen beschwert sich.')}`],
      ['Hinter der Grenze', '', `<p>Deine Hand gehört dir überall, ihre Kraft nicht. Ernten, zaubern und absetzen darfst du nur im eigenen Gebiet. Trägst du etwas hinaus, bleiben dir ${f.reach} Sekunden, dazu ${f.more} Sekunde für je zehn Beter an deinen Altären. Werfen darfst du dagegen immer, auch über die Grenze hinweg. Das ist kein Versehen, sondern Außenpolitik.</p>
<p>Wo die Grenze verläuft und wie du sie verschiebst, steht im ${p.ch('impress', 'Kapitel über Eindruck und Einfluss')}. Menschen aus der Geschichte und besondere Fundstücke dürfen überallhin mit. Und wer dich auf der Reise um Hilfe bittet, lässt dich auch herein: Im Umkreis von ${f.help} Metern um den Ort eines offenen Auftrags greift deine Hand ohne Frist, und Regen bringt sie ebenfalls mit. Ist ein Land gewonnen, reicht sie überallhin.</p>`],
      ['Bauen mit der Hand', '', `${p.list([
    ['Setzen:', `Gebäude aus der Leiste nehmen und ablegen. An einer Straße dreht es sich von selbst mit der Tür zu ihr. Am Rechner baut der Klick, am Handy ziehst du den Umriss zurecht und bestätigst dann.`],
    ['Drehen:', `${p.key('Q')} und ${p.key('E')}, oder ${p.key('Umschalt')} mit dem Mausrad. Mit dem Finger fasst du den Ring um den Umriss an.`],
    ['Felder aufziehen:', `Von einer Ecke zur anderen, zwischen ${p.m(f.field.w[0])} × ${p.m(f.field.d[0])} und ${p.m(f.field.w[1])} × ${p.m(f.field.d[1])} Metern. Straßen und Mauern ziehst du ebenso, nur als Linie.`],
    ['Noch so eins:', 'Halt ein eigenes Haus gedrückt und zieh dann weg, schon hängt ein zweites an der Hand. An einer Mauer setzt du so die Linie fort.'],
    ['Abreißen:', `Antippen, bestätigen. Du bekommst ${f.refund} Prozent des Materials zurück, von einer angefangenen Baustelle alles.`],
  ])}
<p>Welches Gebäude wohin gehört, klärt ${p.ch('buildings', 'das Kapitel über alle Gebäude')}.</p>`],
      ['Die Kreatur anfassen', '', `<p>Heben kannst du sie nicht, sie ist kein Gepäck. Aber du kannst sie erziehen: Langsam über das Fell streichen heißt „gut so“ und bezieht sich auf das, was sie gerade tut oder eben getan hat. Drücken und still halten bricht ab, was sie vorhat. Halt sie nicht länger als ${f.free} Sekunden und leg ihr danach etwas Besseres hin. Ein schneller Wischer ist nur ein Anstupser zum Spielen. Mehr dazu unter ${p.ch('creature', '„Die Kreatur“')}.</p>
${p.scene('heft-stroke', 'Ein junger Löwe steht auf der Wiese, die Hand streicht ihm über die Mähne', 'Lob wirkt langsam und hält lange. Der Löwe weiß genau, wofür es gerade war. Du auch?')}`],
      ['Dieselbe Bewegung, dreimal', 'Alles geht mit der Maus, alles geht mit dem Finger, und das meiste auch ohne beides.', `${p.table('Bewegungen mit Maus, Finger und Tastatur', ['Was du willst', p.game('menu.keys.mouse'), p.game('menu.keys.touch'), p.game('menu.keys.board')], [
    ['Greifen', 'Links halten', 'Finger liegen lassen', '–'], ['Absetzen', 'stillhalten, loslassen', 'stillhalten, loslassen', 'Rücktaste legt alles ab'], ['Werfen', 'in der Bewegung loslassen', 'in der Bewegung loslassen', '–'],
    ['Ausgießen', 'auf den Boden drücken', 'auf den Boden drücken', '–'], ['Land ziehen', 'Boden greifen und ziehen', 'mit einem Finger wischen', 'WASD oder Pfeile'], ['Drehen und neigen', 'rechts ziehen', 'zwei Finger drehen, hoch oder runter schieben', 'Q, E und T, F'],
    ['Näher und weiter', 'Mausrad', 'zwei Finger spreizen', '+ und −'], ['Hinfliegen', 'Doppelklick', 'doppelt tippen', 'Z zum Dorfplatz, K zur Kreatur'], ['Die Zeit weiterdrehen', 'Himmel seitwärts ziehen', 'Himmel seitwärts wischen', '–'], ['Hand ausschütteln', 'viermal schnell hin und her', 'schütteln oder „Ablegen“', 'Rücktaste'],
  ])}
<p>Der Himmel ist kein Scherz. Zieh ihn zur Seite, und aus dem Morgen wird ein Abend. Zurück geht es nicht, und den Schlaf, den du deinen Leuten damit nimmst, holen sie später nach.</p>`],
      ['Am Handy', '', `${p.beside(`<p>Auf dem kleinen Bildschirm fehlt nichts, es liegt nur enger. Ein Finger zieht das Land, zwei Finger regeln den Blick. Hältst du schon etwas fest, bleibt der eine Finger dran und die anderen beiden bewegen die Kamera. Das fühlt sich zwei Minuten lang seltsam an und danach selbstverständlich.</p>
<p>Wischst du über einen Baum, bewegt sich das Land und nicht der Baum. Willst du ihn ausreißen, lass den Finger kurz liegen. Kleine Dinge wie Schafe und Leute kommen dagegen auch bei einer Bewegung sofort mit.</p>
<p>Die Zielscheibe oben links öffnet die „${p.game('ui.ways')}“: Dorfplatz, Kreatur, fremde Städte und deine gemerkten Plätze. Am Handy ersetzt sie die halbe Tastatur. Erklärungen, die am Rechner beim Darüberfahren erscheinen, holst du mit einem längeren Druck auf das Zeichen.</p>`, p.screen('phone', 'Das Spiel auf einem Handy im Hochformat', 'Oben die Vorräte, unten Kreatur und Bauen, dazwischen bleibt die Insel frei.', { sizes: '300px', cls: 'screen tall' }))}`],
      ['Alle Tasten', `Jede davon kannst du ändern: im Menü unter „${p.game('menu.settings')}“ die „${p.game('menu.keys')}“ aufschlagen, eine Taste antippen, die neue drücken. Ist sie schon vergeben, bietet das Spiel den Tausch an.`, `${p.table('Alle Tasten des Spiels, wie sie am Anfang belegt sind', ['Taste', 'Wirkung'], f.keys, { find: 'Tasten durchsuchen' })}
<p class="small-print">Die Liste stammt aus dem Spiel und zeigt die Belegung am Anfang. * Diese beiden sind fest.</p>
${p.tip(`Merk dir Plätze, statt sie zu suchen: ${p.key('Alt')} und eine Zahl speichert, was du ausgewählt hast, ${p.key('Umschalt')} und dieselbe Zahl fliegt wieder hin. Das geht mit Häusern ebenso wie mit Zügen von Soldaten, und denen folgt der Platz sogar.`)}`],
      ['Drei Kunststücke für Fortgeschrittene', `Die Hand kann dazulernen. Bezahlt wird mit Tribut, einmal und für immer.`, `${p.list([
    [`${p.game('ui.ability.hand.signs')} (${f.buy.signs}).`, `Ein Druck auf ${p.key('G')}, ein Strich über den Bildschirm, und das Wunder liegt in der Hand. Das spart den Weg ins Menü. Wer oft zaubert, will es nicht mehr missen.`],
    [`${p.game('ui.ability.hand.several')} (${f.buy.several}).`, `Mit ${p.key('C')} oder der ${p.key('Umschalt')}-Taste fährst du über weitere Dinge derselben Art: bis zu ${f.several.person} Menschen, ${f.several.tree} Bäume oder ${f.several.rock} Felsen auf einmal. Lohnt sich am meisten, wenn du viel baust. Vier Baumeister an einer Baustelle, ein Griff.`],
    [`${p.game('ui.ability.hand.ghost')} (${f.buy.push}).`, `Mit ${p.key('H')} schiebst du Dinge, ohne sie zu fassen, und zwar so sanft, dass sich niemand verletzt. Nett, aber das Letzte, wofür du sparen solltest.`],
  ])}
${f.signs}<p class="small-print">Die sechs Zeichen, je ein Strich, Richtung und Größe egal. Was die Wunder können, steht unter ${p.ch('miracles', '„Wunder und Wunderbauten“')}.</p>`],
      ['Einstellungen, die sich lohnen', '', `${p.list([
    ['Kamera.', 'Schieben, Drehen und Zoomen lassen sich einzeln schneller oder langsamer stellen und umkehren. Wer das Gefühl hat, gegen das Land zu ziehen statt mit ihm, findet hier die Lösung.'],
    [`${p.game('menu.calm')}.`, 'Weniger Wackeln und Schwanken. Blitze haben einen eigenen Schalter.'],
    ['Textgröße.', 'Drei Stufen, am Fernseher und am Handy Gold wert.'],
    ['Grafik.', 'Ruckelt es, stell zuerst sie herunter. Am Spiel selbst ändert sich dadurch nichts.'],
  ])}`],
    ],
  }),
};

export const en = {
  page: {
    title: 'Hand and controls in {name}: mouse, touch, keys', description: 'The {name} handbook, chapter 2: gripping, throwing, scooping and building with mouse, finger and keyboard, and every key of the game in one table.',
    h: 'Hand and controls', intro: 'Move the world, pull up a tree and put a sheep down without accidentally throwing it.',
  },
  words: (f, p) => ({
    top: { alt: 'The huge hand holds a sheep by the back above a flowery meadow', caption: 'The sheep has been through worse. Set down gently, it simply walks on.' },
    glance: [[f.load, 'units of one resource fit into the hand'], [`${f.fill} seconds`, 'are enough to fill it'], [`${f.reach} seconds`, 'is how long it still works beyond your border'], ['4 strokes', 'back and forth, quickly, shake the hand empty']],
    s: [
      ['Grip, set down, throw', 'Three movements, and only one of them hurts.', `${p.beside(`<p class="first"><strong>Grip:</strong> hold the left mouse button or your finger on something until the hand closes, which takes less than a quarter of a second. <strong>Set down:</strong> keep still and let go, and the hand sinks and puts the thing down with care. <strong>Throw:</strong> let go while you are moving. The faster you pull the farther it flies, up to ${f.top} metres a second.</p>
<p>People can take a small bump. Above some ${f.hurt} kilometres an hour a landing injures them, from about ${f.dead} it kills, and the same goes for whoever they land on. Injuries do not heal by themselves; there is a miracle for that. The sea does them no harm: they are washed ashore, wet and unimpressed. A rock that falls into the water, on the other hand, is gone.</p>
<p>Rocks are the best thing to throw in any case. They damage houses, knock down trees and plough through people without slowing down.</p>`, p.aside('What the hand can lift', '<p>Trees, rocks, piles, people, animals and the creature’s toys, however heavy they are.</p><p>It cannot lift houses, catapults, the creature itself or the people of your allies.</p>'))}
${p.tip('A tree or rock you put back almost where it stood counts as never touched. So feel free to pick something up just to see what it is like.')}`],
      ['Scooping and pouring', 'The hand turns into a shovel as soon as it finds something loose.', `<p>Hold it on a pile of wood, food or ore and the stuff trickles in, ${f.load} units in ${f.fill} seconds. A small pile can also be dragged away whole. On a full-grown tree, a rock with ore, a mine or a field ready for harvest you have to keep still for a second first. A ring fills up, then it flows. With the same stuff already in your hand it starts at once.</p>
<p>To pour, press on the ground. A quick tap lets only a little run out. Within ${f.store} metres of a store or a building site everything goes where it is needed. At a site you lose ${f.waste} per cent, at a store nothing. Once supplies are in the store by the village square, you can’t take them out by hand.</p>
${p.scene('heft-pour', 'The hand carries a heap of grain over a field where people are working', 'A whole harvest in one go. The farmers would have needed half a day, and not one of them is complaining.')}`],
      ['Beyond the border', '', `<p>The hand is yours everywhere, its strength is not. Harvesting, casting and setting things down work only on your own land. If you carry something out you have ${f.reach} seconds, plus ${f.more} second for every ten worshippers at your altars. Throwing is always allowed, even across the border. That is not an oversight, it is foreign policy.</p>
<p>Where the border runs, and how to push it, is in ${p.ch('impress', 'the chapter on impressiveness and influence')}. Characters of the story and special finds may go with you anywhere. And whoever asks for your help on the journey also lets you in: within ${f.help} metres of the place of an open quest your hand works for as long as it likes, and may bring rain as well. Once a land is won it reaches everywhere.</p>`],
      ['Building by hand', '', `${p.list([
    ['Placing:', 'take a building from the bar and put it down. By a road it turns its door to the road by itself. With a mouse the click builds; on a phone you drag the outline into place and then confirm.'],
    ['Turning:', `${p.key('Q')} and ${p.key('E')}, or ${p.key('Shift')} and the wheel. With a finger, take hold of the ring around the outline.`],
    ['Drawing fields:', `from corner to corner, between ${p.m(f.field.w[0])} × ${p.m(f.field.d[0])} and ${p.m(f.field.w[1])} × ${p.m(f.field.d[1])} metres. Roads and walls work the same way, only as a line.`],
    ['Another one of these:', 'hold one of your own houses and pull away, and a second one hangs from your hand. On a wall this carries on the line.'],
    ['Demolishing:', `tap, confirm. You get ${f.refund} per cent of the material back, and all of it from an unfinished site.`],
  ])}
<p>Which building belongs where is a matter for ${p.ch('buildings', 'the chapter on all buildings')}.</p>`],
      ['Touching the creature', '', `<p>You cannot lift it; it is not luggage. You can bring it up, though. A slow stroke along the fur means “well done” and refers to what it is doing or has just done. Press and keep still, and it stops what it had in mind. Do not hold it for more than ${f.free} seconds, and give it something better afterwards. A quick swipe is only a nudge, an invitation to play. There is more on this in ${p.ch('creature', '“The creature”')}.</p>
${p.scene('heft-stroke', 'A young lion stands in the meadow while the hand strokes its mane', 'Praise works slowly and lasts. The lion knows exactly what that was for. Do you?')}`],
      ['One movement, three ways', 'Everything works with a mouse, everything works with a finger, and most of it without either.', `${p.table('Movements with mouse, finger and keyboard', ['What you want', p.game('menu.keys.mouse'), p.game('menu.keys.touch'), p.game('menu.keys.board')], [
    ['Grip', 'hold left', 'leave the finger there', '–'], ['Set down', 'keep still, let go', 'keep still, let go', 'Backspace lays it all down'], ['Throw', 'let go while moving', 'let go while moving', '–'],
    ['Pour', 'press on the ground', 'press on the ground', '–'], ['Pull the land', 'grip the ground and drag', 'swipe with one finger', 'WASD or arrows'], ['Turn and tilt', 'drag right', 'twist two fingers, or move both up or down', 'Q, E and T, F'],
    ['Closer and farther', 'wheel', 'spread two fingers', '+ and −'], ['Fly there', 'double click', 'double tap', 'Z to the village square, K to the creature'], ['Turn time forward', 'drag the sky sideways', 'swipe the sky sideways', '–'], ['Shake the hand out', 'four quick strokes', 'shake, or “Lay down”', 'Backspace'],
  ])}
<p>The sky is not a joke. Drag it aside and morning turns into evening. It does not go backwards, and the sleep you take from your people that way they will catch up on later.</p>`],
      ['On a phone', '', `${p.beside(`<p>Nothing is missing on the small screen, it only sits closer together. One finger pulls the land, two fingers move the view. If you are already holding something, that finger stays where it is and the other two move the camera. This feels odd for two minutes and natural ever after.</p>
<p>Swipe across a tree and the land moves, not the tree. To pull it up, let the finger rest for a moment. Small things such as sheep and people come along even when you are moving.</p>
<p>The target at the top left opens the “${p.game('ui.ways')}”: village square, creature, foreign towns and the places you have marked. On a phone it replaces half the keyboard. Explanations that appear under a mouse are there too: press the sign a little longer.</p>`, p.screen('phone', 'The game on a phone held upright', 'Stores at the top, creature and building at the bottom, and the island in between left alone.', { sizes: '300px', cls: 'screen tall' }))}`],
      ['Every key', `You can change nearly all of them: open “${p.game('menu.settings')}” in the menu, look for “${p.game('menu.keys')}”, tap a key and press the new one. If that one is taken, the game offers to swap.`, `${p.table('Every key of the game as it is at first', ['Key', 'What it does'], f.keys, { find: 'Search the keys' })}
<p class="small-print">This list comes from the game itself and shows the keys as they are at first. * These two are fixed.</p>
${p.tip(`Mark places instead of looking for them. ${p.key('Alt')} and a number remembers what you have selected, ${p.key('Shift')} and the same number flies back to it. This works for houses as well as for platoons, and the mark even follows the soldiers.`)}`],
      ['Three tricks for later', 'The hand can learn. You pay in tribute, once, and keep it for good.', `${p.list([
    [`${p.game('ui.ability.hand.signs')} (${f.buy.signs}).`, `Press ${p.key('G')}, draw one line across the screen, and the miracle lies in your hand without a trip to the menu. Anybody who casts a lot will not want to go back.`],
    [`${p.game('ui.ability.hand.several')} (${f.buy.several}).`, `With ${p.key('C')} or the ${p.key('Shift')} key you sweep over more things of the same kind: up to ${f.several.person} people, ${f.several.tree} trees or ${f.several.rock} rocks at once. Best for those who build a lot. Four builders to a site, one grip.`],
    [`${p.game('ui.ability.hand.ghost')} (${f.buy.push}).`, `With ${p.key('H')} you push things without taking hold of them, too gently to hurt anybody. Charming, and the last thing on this list to save up for.`],
  ])}
${f.signs}<p class="small-print">The six signs, one line each, in any direction and at any size. What the miracles do is in ${p.ch('miracles', '“Miracles and wonders”')}.</p>`],
      ['Settings worth knowing', '', `${p.list([
    ['Camera.', 'Moving, turning and zooming can be made faster, slower or reversed, each on its own. If you feel you are pulling against the land and not with it, this is the cure.'],
    [`${p.game('menu.calm')}.`, 'Less shaking and swaying. Flashes have a switch of their own.'],
    ['Text size.', 'Three steps, a blessing on a television and on a phone.'],
    ['Graphics.', 'If the picture stutters, turn this down first. It changes nothing about the game itself.'],
  ])}`],
    ],
  }),
};
