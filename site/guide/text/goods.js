// Words of chapter 4. The shape of the text and what `f` and `p` are: ../kit.js. No number of the game is typed here.

export const de = {
  page: {
    title: 'Rohstoffe in {name}: Nahrung, Holz und Erz', description: 'Das Handbuch zu {name}, Kapitel 4: woher Nahrung, Holz und Erz kommen, wie viele Bauern eine Stadt braucht, was nachwächst und was für immer weg ist.',
    h: 'Rohstoffe', intro: 'Wie viel Nahrung braucht deine Stadt? Woher bekommst du Holz und Erz? So erkennst du Engpässe und füllst die Lager wieder auf.',
  },
  words: (f, p) => ({
    top: { alt: 'Zwei Bauern tragen volle Körbe an einem reifen Feld entlang, dahinter die Häuser der Stadt', caption: 'Der Weg vom Feld zum Lager. An seiner Länge hängt mehr, als man glaubt.' },
    glance: [[f.JOBS.farmer.perDay, 'Nahrung erntet ein Bauer am Tag'], [f.JOBS.forester.perDay, 'Holz schlägt ein Förster'], [f.JOBS.miner.perDay, 'Erz bricht ein Bergmann'], [f.store, 'von jedem Rohstoff fasst das Lager am Dorfplatz']],
    s: [
      ['Die drei auf einen Blick', '', `${p.table('Rohstoffe und ihre Quellen', ['Rohstoff', 'Kommt aus', 'Wächst nach?'], [
    [p.game('ui.food'), `Feldern, Schafen (${f.sheep}), Rehen (${f.deer})`, 'ja, solange jemand das Feld bestellt'], [p.game('ui.wood'), `Bäumen, ${f.sapling} Einheiten in einem Schössling, ${f.tree} in einem ausgewachsenen`, `ja, in etwa ${f.ripe} Tagen bis zur Fällreife`], [p.game('ui.ore'), `Felsen, rund ${f.rock} in einem mittelgroßen`, 'nein, nie'],
  ])}
<p>Was im Lager liegt, zeigt die Leiste oben, der Pfeil daneben die Richtung. Alles, was in der Landschaft herumliegt, tragen freie Bewohner nach und nach heim. Verderben kann es nicht, brennen schon.</p>`],
      ['Nahrung: auf die Hände kommt es an', 'Ein Feld reift nicht von allein. Es reift, weil jemand darin arbeitet.', `<p class="first">Das ist der häufigste Irrtum im ganzen Spiel. Drei leere Felder bringen genau so viel wie keins, und eine Handvoll Bauern auf einem großen Feld bringt so viel wie dieselben Bauern auf einem kleinen. Ein normales Feld bietet ${f.field} Leuten Platz. Erst wenn sie sich drängeln, brauchst du ein zweites, und das kostet ${f.fieldWood} Holz.</p>
<p>Wie viele Bauern nötig sind, lässt sich ausrechnen. Jeder Kopf isst ${f.eats} Nahrung am Tag, Kinder mitgezählt, Soldaten das Doppelte.</p>
${p.table('Wie viele Bauern eine Stadt braucht', ['Bewohner', { h: 'Bedarf am Tag', num: true }, { h: 'Bauern als Jünger', num: true }, { h: 'oder freie Leute', num: true }, { h: 'mit Kornspeicher', num: true }], f.town)}
<p>Leg zwei Bauern drauf, dann wächst der Vorrat. Mehr lohnt sich nicht, denn Nahrung kann man nicht verkaufen, und ein volles Lager macht niemanden satter.</p>
${p.beside(`<p><strong>Der Boden</strong> macht einen Unterschied, aber einen kleineren, als die Farbe des Umrisses verspricht: von ${f.worst} Prozent am schlechtesten Platz bis ${f.best} am besten. Gut ist es am Wasser, höchstens ${f.water} Meter entfernt, tief gelegen und eben. Ein mittelmäßiges Feld gleich neben dem Dorfplatz schlägt trotzdem das beste am anderen Ende der Bucht.</p>
<p><strong>Das Wetter</strong> redet mit. Regen beschleunigt, Trockenheit bremst etwas, und bei Schnee steht die Arbeit still.</p>`, p.tip(`Das Wasserwunder kostet ${f.mana} Mana und ist der beste Notgroschen. Geworfen lässt es Felder in weitem Umkreis um gut ein Drittel reifen. Gegossen reicht es, um ein einziges Feld fast ganz reif zu machen. Ernten müssen es deine Leute aber immer noch selbst.`))}
<p>Schafe und Rehe sind ein Zubrot. Trag sie zum Lager, wenn es eilt. Lässt du wenigstens ein paar stehen, vermehrt sich die Herde, bis zu ${f.herd.most} Tiere.</p>`],
      ['Holz: wer fällt, pflanzt nach', '', `<p>Förster nehmen nur Bäume, die groß genug sind, und stecken an derselben Stelle einen neuen Schössling in die Erde. Ein Wald, den Förster bewirtschaften, bleibt also ein Wald. Nach ${f.ripe} Tagen kann der Baum wieder gefällt werden, nach ${f.grow} ist er ausgewachsen, und alte Bäume säen sich ringsum von selbst aus.</p>
<p>Deine Hand pflanzt nichts nach. Jeder Baum, den du ausreißt und ins Lager trägst, ist für immer weg. Das ist der schnellste Weg an Holz, und für die ersten drei Villen genau richtig. Wer danach so weitermacht, wohnt bald in einer Steppe, und die Förster laufen eine halbe Tagesreise.</p>
${p.scene('heft-tree', 'Die Hand trägt einen ausgerissenen Baum über die Wiese zur Stadt', 'Schnell, bequem und endgültig. Willst du ihn doch behalten, setz ihn sanft ab, dann schlägt er wieder Wurzeln.')}
<p>Ein Schauer aus dem Wasserwunder bringt auch Bäume voran. Über einem Jungwald gegossen, spart er dir einen Tag. Gießt du Wildwuchs am Feldrand, reift das Korn schneller und auf freiem Boden daneben wachsen bis zu vier junge Bäume. Für die Ernte brauchst du weiterhin Bauern.</p>`],
      ['Erz: der Vorrat, der nur kleiner wird', '', `<p>Erz steckt in den Felsen, die überall herumliegen, und wenn sie verbraucht sind, ist Schluss. Du darfst sie auch im Ganzen zum Lager tragen, das ist sogar der übliche Weg. Eine <strong>Mine</strong> gibt es nur im freien Spiel, eine für jeden Gott, je nach Einstellung mit ${f.mines[0]}, ${f.mines[1]} oder ${f.mines[2]} Erz. Auch aus ihr schöpft die Hand.</p>
<p>Überleg dir also, wofür. Ein Brunnen, ein Kornspeicher, ein Landhaus: gut angelegt. Katapulte und Wunderbauten verschlingen ganze Hügel. Felsen am Rand deines Gebiets holst du zuerst, denn die in der Mitte laufen dir nicht weg, die am Rand gehören morgen vielleicht jemand anderem.</p>
${p.mistake('Felsen als Wurfgeschosse zu verbrauchen macht Spaß und ist teuer. Was im Meer landet, kommt nicht wieder.')}`],
      ['Der weite Weg', 'Nicht die Arbeit kostet Zeit, sondern das Laufen.', `<p>Die Tagesleistungen oben gelten, wenn das Lager ungefähr ${p.m(f.W.way)} Meter entfernt ist. Weiter draußen bricht der Ertrag ein:</p>
${p.table('Ertrag nach Entfernung zum Lager', ['Weg zum Lager', { h: p.game('job.farmer'), num: true }, { h: p.game('job.forester'), num: true }, { h: p.game('job.miner'), num: true }], [10, 25, 50, 80].map((m) => [`${m} Meter`, ...f.far(m)]))}
<p>Drei Mittel helfen. Eine <strong>Straße</strong>, die nichts kostet. Ein <strong>${p.b('storehouse')}</strong> draußen am Wald, für ${f.storehouse} Holz, wenn du dort lange bleiben willst. Oder der <strong>Bauer, der nebenan wohnt</strong>: Steht sein Haus näher als ${f.home} Meter am Feld, schafft er ${f.homeBoost} Prozent mehr. Weiter als ${f.reach} Meter vom Dorfplatz geht ohnehin niemand arbeiten.</p>
<p>${p.b('granary')}, ${p.b('sawmill')} und ${p.b('smelter')} machen die Arbeit im Umkreis von ${f.r} Metern um ${f.boost} Prozent schneller, voll besetzt um ${f.all}. Schneller, wohlgemerkt: Aus einem Felsen kommt dadurch kein Krümel mehr heraus. Welcher Betrieb sich wann lohnt, steht ${p.ch('buildings', 'bei den Gebäuden', 'dorfplatz-felder-betriebe')}.</p>`],
      ['Die Hand als Abkürzung', '', `<p>Ein Bergmann trägt eine Kiepe, du trägst den Berg. Für alles, was einmal schnell gehen muss, bist du selbst die beste Arbeitskraft: ${f.load} Einheiten auf einen Griff, ohne Weg und ohne Pause. Mit der Zeit wird dir das zu mühsam, und das ist richtig so. Die Regel für die ersten Tage: Was du heute brauchst, holst du. Was du jeden Tag brauchst, überlässt du den Leuten.</p>
<p>Material direkt auf eine Baustelle zu setzen spart dem Baumeister den Weg, kostet aber ${f.waste} Prozent. Bei einer Villa: machen. Bei einem Wunderbau: lieber ein Lager daneben.</p>`],
      ['Was ist genug?', '', `<p>Freie Leute kümmern sich um Holz, bis etwa ${p.n(f.stock.wood[0])} Einheiten und dazu ${f.stock.wood[1]} je Bewohner daliegen, bei Erz bis ${f.stock.ore[0]} und ${f.stock.ore[1]} je Bewohner. Willst du mehr, brauchst du Jünger. Bei ${f.store} von einem Rohstoff ist das Lager am Dorfplatz voll, dann lassen die Sammler dieses einen Rohstoffs die Arbeit sein. Die Nahrung allein würde bei hundert Bewohnern ${f.cap} Tage reichen. So weit muss es nie kommen.</p>
${p.beside(p.list([
    ['Der Pfeil bei der Nahrung zeigt nach unten.', 'Mehr Bauern, nicht mehr Felder. Erst wenn auf dem Feld alle Plätze besetzt sind, ein neues.'],
    ['Es ist genug da, aber niemand baut.', 'Baumeister fehlen. Setz zwei an die Baustelle.'],
    ['Holz ist immer knapp.', 'Schau, wo die Förster arbeiten. Vermutlich ist der Wald weg und der Weg lang.'],
    ['Alles ist knapp.', `Zu viele Kinder, zu wenig Erwachsene. Halt mit neuen Häusern einen Tag inne. Kinder wachsen heran, das Problem also ebenfalls.`],
  ]), p.aside('Fällt eine Stadt in Not', `<p>Ist das Lager leer, suchen die Leute noch im Umkreis nach losen Stapeln. Eine Handvoll Korn, mitten auf den Platz gegossen, rettet den Tag.</p><p>Hungern darf eine Stadt zwei Tage, bevor es ernst wird. Mehr dazu ${p.ch('people', 'im Kapitel über die Bewohner', 'alt-werden-und-sterben')}.</p>`))}`],
    ],
  }),
};

export const en = {
  page: {
    title: 'Resources in {name}: food, wood and ore', description: 'The {name} handbook, chapter 4: where food, wood and ore come from, how many farmers a town needs, what grows back and what is gone for good.',
    h: 'Resources', intro: 'How much food does your town need? Where can you find wood and ore? Spot shortages early and refill your stores.',
  },
  words: (f, p) => ({
    top: { alt: 'Two farmers carry full baskets past a ripe field, with the houses of the town behind it', caption: 'The walk from the field to the store. More depends on its length than you would think.' },
    glance: [[f.JOBS.farmer.perDay, 'food a day from one farmer'], [f.JOBS.forester.perDay, 'wood from a forester'], [f.JOBS.miner.perDay, 'ore from a miner'], [f.store, 'of each resource fit in the store by the village square']],
    s: [
      ['All three at a glance', '', `${p.table('Resources and where they come from', ['Resource', 'Comes from', 'Does it grow back?'], [
    [p.game('ui.food'), `fields, sheep (${f.sheep}), deer (${f.deer})`, 'yes, as long as somebody works the field'], [p.game('ui.wood'), `trees, ${f.sapling} units in a sapling, ${f.tree} in a full-grown one`, `yes, ready to fell after about ${f.ripe} days`], [p.game('ui.ore'), `rocks, some ${f.rock} in one of middling size`, 'no, never'],
  ])}
<p>The bar at the top shows what is in store, and the arrow beside it which way things are going. Whatever is lying about in the land gets carried home by free villagers in time. It cannot rot, though it can burn.</p>`],
      ['Food: it is the hands that count', 'A field does not ripen by itself. It ripens because somebody is working in it.', `<p class="first">No mistake is more common in this game. Three empty fields give exactly as much as none, and a handful of farmers in a big field bring in what the same farmers would in a small one. An ordinary field has room for ${f.field}. Only when they get in each other’s way do you need a second, and that costs ${f.fieldWood} wood.</p>
<p>How many farmers it takes can be worked out. Every mouth takes ${f.eats} food a day, children included, and soldiers twice that.</p>
${p.table('How many farmers a town needs', ['People', { h: 'Needed a day', num: true }, { h: 'Farmers as disciples', num: true }, { h: 'or free people', num: true }, { h: 'with a granary', num: true }], f.town)}
<p>Add two farmers and the store will grow. There is no point in more: food cannot be sold, and a full store makes nobody any fuller.</p>
${p.beside(`<p><strong>The ground</strong> matters, but less than the colour of the outline suggests: from ${f.worst} per cent in the worst spot to ${f.best} in the best. Good land is level, low, and within ${f.water} metres of water. Even so, a middling field right beside the village square beats the finest one at the far end of the bay.</p>
<p><strong>The weather</strong> has a say too. Rain speeds things up, drought slows them a little, and in snow the work stands still.</p>`, p.tip(`The water miracle costs ${f.mana} mana and is the best rainy-day fund there is. Thrown, it brings on fields over a wide area by a good third. Poured, it takes a single field most of the way to ripe. Your people still have to bring the harvest in.`))}
<p>Sheep and deer are a side dish. Carry them to the store when time is short. Leave at least a few standing and the herd will grow again, up to ${f.herd.most} animals.</p>`],
      ['Wood: they fell one and plant one', '', `<p>Foresters only take trees that are large enough, and put a new sapling into the ground on the same spot. A wood looked after by foresters stays a wood. The tree can be felled again after ${f.ripe} days and is full-grown after ${f.grow}, and old trees sow themselves all around.</p>
<p>Your hand plants nothing. Every tree you pull up and carry to the store is gone for good. It is the fastest way to timber, and just right for your first three villas. Carry on like that and you will soon be living on a plain, with your foresters walking half the day.</p>
${p.scene('heft-tree', 'The hand carries an uprooted tree across the meadow towards the town', 'Quick, convenient and final. If you would rather keep it, set it down gently and it takes root again.')}
<p>A shower from the water miracle helps trees along too. Poured over a young wood it saves you a day. Pour Overgrowth along the edge of a field to ripen the grain faster and raise up to four young trees on the open ground beside it. You still need farmers for the harvest.</p>`],
      ['Ore: the store that only shrinks', '', `<p>Ore is in the rocks lying all over the land, and when they are used up, that is that. You may carry them to the store whole, which is in fact the usual way. A <strong>mine</strong> exists only in free play, one for each god, holding ${f.mines[0]}, ${f.mines[1]} or ${f.mines[2]} ore depending on your settings. The hand can scoop from it as well.</p>
<p>So think about what you want it for. A well, a granary, a cottage: money well spent. Catapults and wonders swallow whole hills. Fetch the rocks at the edge of your land first. Those in the middle are not going anywhere, while those at the edge may be somebody else’s tomorrow.</p>
${p.mistake('Using up rocks as missiles is great fun and expensive. What lands in the sea does not come back.')}`],
      ['The long way home', 'It is not the work that takes the time, it is the walking.', `<p>The daily figures above hold when the store is about ${p.m(f.W.way)} metres away. Farther out the yield falls off:</p>
${p.table('Yield by distance to the store', ['Way to the store', { h: p.game('job.farmer'), num: true }, { h: p.game('job.forester'), num: true }, { h: p.game('job.miner'), num: true }], [10, 25, 50, 80].map((m) => [`${m} metres`, ...f.far(m)]))}
<p>There are three remedies. A <strong>road</strong>, which costs nothing. A <strong>${p.b('storehouse')}</strong> out by the wood for ${f.storehouse} wood, if you mean to stay there. Or a <strong>farmer who lives next door</strong>: with his home within ${f.home} metres of the field he gets ${f.homeBoost} per cent more done. Nobody goes to work farther than ${f.reach} metres from the village square in any case.</p>
<p>${p.b('granary')}, ${p.b('sawmill')} and ${p.b('smelter')} speed up the work within ${f.r} metres by ${f.boost} per cent, or by ${f.all} with a full crew. Speed up, mind you: not one crumb more comes out of a rock. Which of them pays off when is explained ${p.ch('buildings', 'with the buildings', 'village-square-fields-workshops')}.</p>`],
      ['The hand as a short cut', '', `<p>A miner carries a basket, you carry the mountain. For anything that has to happen fast you are the best worker you have: ${f.load} units at a time, no walking, no breaks. In time it will become a chore, and so it should. The rule for the first days: what you need today, you fetch. What you need every day, you leave to your people.</p>
<p>Setting material straight down at a site saves the builder a walk but costs ${f.waste} per cent. For a villa, do it. For a wonder, better put a storehouse next to it.</p>`],
      ['How much is enough?', '', `<p>Free people look after wood until some ${p.n(f.stock.wood[0])} units plus ${f.stock.wood[1]} for each inhabitant are in store, and after ore up to ${f.stock.ore[0]} plus ${f.stock.ore[1]} each. If you want more than that, you need disciples. At ${f.store} of any one resource the store by the village square is full, and those who gather it down tools. That much food would last a hundred people ${f.cap} days. It never has to come to that.</p>
${p.beside(p.list([
    ['The arrow beside the food points down.', 'More farmers, not more fields. A new field only when every place in the old one is taken.'],
    ['There is plenty of everything, but nobody builds.', 'You are short of builders. Put two at the site.'],
    ['Wood is always scarce.', 'Look where your foresters are working. The wood is probably gone and the walk is long.'],
    ['Everything is scarce.', 'Too many children, too few adults. Hold off on new homes for a day. The children will, quite literally, grow out of it.'],
  ]), p.aside('When a town is starving', `<p>With the store empty, people still look for loose piles nearby. A handful of grain poured onto the square will save the day.</p><p>A town can go hungry for two days before it gets serious. There is more on this in ${p.ch('people', 'the chapter on people', 'growing-old-and-dying')}.</p>`))}`],
    ],
  }),
};
