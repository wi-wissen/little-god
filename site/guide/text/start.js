// Words of chapter 1. The shape of the text and what `f` and `p` are: ../kit.js. No number of the game is typed here.

export const de = {
  page: {
    title: 'Die ersten zehn Minuten in {name}: guter Start', description: 'Das Handbuch zu {name}, Kapitel 1: was du in den ersten zehn Minuten tust und in welcher Reihenfolge, damit deine Stadt wächst und nicht nur herumsteht.',
    h: 'Die ersten zehn Minuten', intro: 'Deine erste Stadt braucht Holz, Nahrung und Platz zum Schlafen. Mit diesen acht Handgriffen bringst du sie zum Laufen.',
  },
  words: (f, p) => ({
    top: { alt: 'Eine riesige Hand hält eine Frau am Kragen über den Platz einer kleinen Stadt, unten schauen Leute hoch', caption: 'Bewerbungsgespräch. Wo die Hand sie absetzt, dort arbeitet sie künftig.' },
    glance: [[`${f.villa}`, 'Holz kostet deine erste Villa'], [`${f.beds}`, 'Betten bringt sie, und ohne freies Bett kommt kein Kind'], [`${f.day} Minuten`, 'dauert ein Tag im Spiel, die Nacht davon gut anderthalb'], [`${f.feeds}`, 'Menschen ernährt ein einziger Bauer']],
    s: [
      ['Bevor es losgeht', '', `<p class="first">Im Hauptmenü führen zwei Wege ins Spiel. <strong>${p.game('menu.play')}</strong> beginnt die Reise: acht Länder, und das erste bringt dir alles Nötige bei. <strong>${p.game('menu.free')}</strong> wirft dich gleich auf eine Insel mit Gegnern, dafür mit vollem Beutel. Wer noch nie eine Stadt am Kragen gepackt hat, nimmt die Reise. Im ersten Land kann man nicht verlieren, also ist es der richtige Ort für Fehler.</p>
<p>Dann wählst du deine Kreatur. Es gibt ${f.species === 5 ? 'fünf' : f.species} Tiere, und keines ist ein Fehlgriff, denn die Unterschiede liegen im Charakter und kaum in der Kraft. Nimm das, dem du gern beim Aufwachsen zusiehst, du wirst es lange tun. Den Rest erzählt ${p.ch('creature', 'das Kapitel über die Kreatur')}.</p>`],
      ['Was der Bildschirm sagt', 'Die Anzeige passt auf einen Blick, wenn man weiß, wo was steht.', `${p.plan('start', 'Das Spiel mit allen Anzeigen am Rand', [
    { x: 60.5, y: 5.6, h: 'Vorräte, Bewohner, Laune.', p: 'Neben Nahrung, Holz und Erz zeigt ein Pfeil, ob es mehr oder weniger wird. Bei den Bewohnern steht hinter dem Strich, wie viele Betten es gibt. Ist die erste Zahl größer als die zweite, schläft jemand draußen.' },
    { x: 19, y: 12.5, h: `${p.game('ui.quests')}.`, p: `Was gerade von dir gewünscht wird. „${p.game('ui.quest.show')}“ fliegt an die richtige Stelle.` },
    { x: 80, y: 10, h: 'Tageszeit und Tempo.', p: 'Anhalten, einfach, doppelt, vierfach. Im Stillstand darfst du schauen, aber nichts anfassen.' },
    { x: 88.5, y: 73, h: `${p.game('ui.miracles')}.`, p: `Regen kannst du von Anfang an rufen, sobald genug Mana da ist. Der dunkle Knopf darüber gehört deiner Stadt.` },
    { x: 11.5, y: 88, h: 'Deine Kreatur.', p: 'Ein Druck auf das Bild öffnet ihre Karte. Ein Ausrufezeichen heißt: Sie hat Hunger oder ist müde.' },
    { x: 88.5, y: 88, h: `${p.game('ui.build')}.`, p: `Daneben steht der Bauwunsch, also das, was deinen Leuten am meisten fehlt. Du kannst ihn direkt ins Land ziehen.` },
  ], 'Rührst du acht Sekunden lang nichts an, verblasst alles und du hast freie Sicht. Bei der ersten Bewegung ist es wieder da.')}`],
      ['Zehn Minuten, acht Handgriffe', 'Die Zeiten sind Richtwerte. Wichtiger ist die Reihenfolge.', `${p.steps([
    ['Minute 0: Umsehen.', `Zieh das Gelände unter der Hand entlang und zoome an die Häuser heran. Such Feld, Wald und Altar. Klick auf einen Bewohner, um zu sehen, wo er wohnt und was ihm fehlt.`],
    ['Minute 1: Zwei Bäume ausreißen.', `Greif einen Baum und zieh sofort, damit er mit den Wurzeln herauskommt. Setz ihn am Dorfplatz ab. Ein ausgewachsener Baum bringt ${f.tree} Holz. Für eine Villa brauchst du ${f.villa}.`],
    ['Minute 2: Die erste Villa.', `Öffne ${p.game('ui.build')} und zieh die ${p.game('building.villa')} an eine Straße, möglichst auf einen Hügel. Sie hat ${f.beds} Betten. Nur wenn ein Bett frei ist, kann ein Kind zur Welt kommen.`],
    ['Minute 3: Bauleute.', `Setz zwei Erwachsene neben der Baustelle ab. Sie werden Baumeister. Mit einer vollen Mannschaft von ${p.n(f.crew)} Leuten steht die Villa in ${f.time}.`],
    ['Minute 4: Ein Bauer, ein Förster.', `Setz je eine Person am Feld und am Waldrand ab, höchstens ${f.near} Meter entfernt. So arbeiten beide als Jünger mit voller Kraft. Ohne Auftrag schaffen sie ${f.free} Prozent. Ein Bauer erntet täglich ${f.farmer} Nahrung für ${f.feeds} Menschen. Ein Förster liefert ${f.forester} Holz.`],
    ['Minute 5: Die Kreatur streicheln.', `Streich deiner Kreatur langsam übers Fell, wenn sie dir hilft. Nach rund ${f.stroke} Sekunden Lob merkt sie sich die Tat. Das klappt leider auch beim Plündern einer Scheune.`],
    ['Minute 6: Ein Beter.', `Setz jemanden neben dem Altarbecken ab. Solange dein Jünger betet, bekommst du etwa ein Mana pro Sekunde für deine Wunder. Mit Essens- und Schlafpausen sind das knapp zweihundert am Tag.`],
    ['Minute 7 bis 10: Noch eine Villa.', `Bau die nächste Villa, bevor alle Betten belegt sind. Setz abseits von Wald und Feld einen Mann höchstens ${f.family} Meter von einer Frau entfernt ab. Als Familiengründer verdoppelt er die Chance auf Nachwuchs in seinem Haus.`],
  ])}
${p.scene('heft-tree', 'Die Hand trägt einen ausgerissenen Baum über die Wiese zur Stadt', 'Bauholz im Direktversand. Am Dorfplatz absetzen, nicht werfen: Was fliegt, landet nicht im Lager.')}
<p>Nach gut sechs Minuten wird es dunkel, und die Arbeit ruht für ${f.night}. Nutz die Zeit für den nächsten Bauplatz, oder dreh das Tempo hoch.</p>`],
      ['Was am Anfang schiefgeht', '', `${p.beside(p.list([
    ['Leute fallen lassen.', 'Wer beim Loslassen schwungvoll weiterzieht, wirft. Ein sanft abgesetzter Mensch ist ein Jünger, ein geworfener liegt erst einmal auf der Nase. Halt die Hand still, dann loslassen.'],
    ['Alle zu Jüngern machen.', 'Jünger tun genau das, was du gesagt hast, auch wenn es Unsinn geworden ist. Lass die Hälfte frei. Sie verteilen sich dorthin, wo es gerade fehlt, und tragen herumliegendes Holz heim.'],
    ['Zu spät bauen.', `Ein Kind braucht ${f.grown} Minuten, bis es arbeitet. Das Bett, das heute fehlt, fehlt dir also noch lange.`],
    ['Das Feld vergessen.', `Jeder Kopf isst ${f.eats} Nahrung am Tag. Eine wachsende Stadt überholt ihr erstes Feld schnell. Ein weiteres kostet nur ${f.field} Holz.`],
  ]), p.mistake(`Der Altar hat in der Mitte ein Becken. Wen du dort hineinsetzt, höchstens ${f.basin} Meter von der Mitte, der betet nicht, der wird geopfert. Das bringt viel Mana auf einmal, einen Bewohner weniger und einen Ruf, den man nicht so schnell loswird.`))}`],
      ['Gut oder böse?', 'Musst du noch nicht wissen.', `<p>Niemand fragt dich in den ersten zehn Minuten nach deiner Gesinnung. Du beantwortest es trotzdem: Wer Platz zwischen den Häusern lässt, seine Leute zufrieden hält und Fremde aufnimmt, rückt langsam nach oben, wer Leute wirft oder opfert, schnell nach unten. Beides führt zum Ziel. Nur das Schwanken kostet, denn dann bekommst du von keiner Seite die Vorteile. Was genau zählt, steht im Kapitel ${p.ch('sides', '„Gut und böse“')}.</p>
${p.sides({ h: 'Der sanfte Anfang', p: `Häuser mit Abstand, zufriedene Leute, viele Kinder. Langsamer Start, aber die Stadt trägt sich bald selbst. Paare brauchen dafür eine Laune von wenigstens ${f.sad}.`, pic: 'heft-villa-good', alt: p.game('building.villa') }, { h: 'Der harte Anfang', p: 'Ein Opfer am Altar, und das erste Wunder ist sofort bezahlt. Es fehlt dann ein Paar Hände auf dem Feld, und zwar für immer. Mit zwanzig Leuten ist das ein hoher Preis.', pic: 'heft-altar-evil', alt: p.game('building.altar') })}`],
      ['So sollte es jetzt aussehen', 'Eine kleine Prüfung nach zehn Minuten.', `${p.list([
    'Die zweite Zahl bei den Bewohnern ist größer als die erste.',
    'Der Pfeil neben der Nahrung zeigt nicht nach unten.',
    'Ein Bauer, ein Förster, ein Beter und zwei Baumeister haben für den Anfang ihre Aufgabe von dir, alle anderen sind frei.',
    'Die nächste Villa ist im Bau oder das Holz dafür liegt bereit.',
    'Deine Kreatur hat wenigstens einmal erfahren, dass du etwas gut fandest.',
  ])}
${p.beside(`<p>Stimmt das alles, läuft die Stadt von allein weiter, und du kannst dich dem widmen, wofür du gekommen bist. Als Nächstes lohnen sich ein Gehege für die Kreatur (${p.b('pen', 'warum so früh?')}) und ein zweites Feld. Fehlt etwas, hilft ${p.ch('goods', 'das Kapitel über Rohstoffe')} bei leeren Lagern und ${p.ch('people', 'das über die Bewohner')} bei schlechter Laune.</p>
<p>Um das Speichern musst du dich nicht kümmern. Das Spiel sichert jede Minute von selbst, dazu gibt es drei Plätze für Stände, die du aufheben willst.</p>`, p.aside('Und im freien Spiel?', `<p>Dort beginnst du mit ${f.skirmish.people} Leuten, ${f.skirmish.food} Nahrung, ${f.skirmish.wood} Holz und <strong>${f.skirmish.tribute} Tribut</strong>. Die Nahrung reicht ${f.skirmish.lasts} Tage. Die acht Handgriffe bleiben dieselben, davor kommt einer dazu: Gib einen Teil des Tributs aus. Mit Brunnen und Kornspeicher machst du nichts falsch, den Rest sagt ${p.ch('tribute', 'das Kapitel über Tribut')}.</p>`))}`],
    ],
  }),
};

export const en = {
  page: {
    title: 'The first ten minutes in {name}: a good start', description: 'The {name} handbook, chapter 1: what to do in your first ten minutes, and in which order, so that your town grows instead of standing around.',
    h: 'The first ten minutes', intro: 'Your first town needs wood, food and somewhere to sleep. These eight steps will get it going.',
  },
  words: (f, p) => ({
    top: { alt: 'A huge hand holds a woman by the collar above the square of a small town while people look up', caption: 'A job interview. Wherever the hand puts her down is where she works from now on.' },
    glance: [[`${f.villa}`, 'wood buys your first villa'], [`${f.beds}`, 'beds come with it, and no free bed means no child'], [`${f.day} minutes`, 'make a day in the game, about a minute and a half of them night'], [`${f.feeds}`, 'people live off a single farmer']],
    s: [
      ['Before you begin', '', `<p class="first">The main menu offers two ways in. <strong>${p.game('menu.play')}</strong> starts the journey: eight lands, the first of which teaches you everything you need. <strong>${p.game('menu.free')}</strong> drops you on an island with rivals and a full purse. If you have never picked up a town by the collar, take the journey. The first land cannot be lost, which makes it the right place for mistakes.</p>
<p>Then you choose your creature. There are ${f.species === 5 ? 'five' : f.species} animals and no wrong answer, because they differ in character and hardly at all in strength. Take the one you would like to watch growing up, for you will be doing a lot of that. The rest is in ${p.ch('creature', 'the chapter on the creature')}.</p>`],
      ['Reading the screen', 'One glance will do, once you know which corners matter.', `${p.plan('start', 'The game with everything it displays around the edge', [
    { x: 60.5, y: 5.6, h: 'Stores, people, mood.', p: 'An arrow beside food, wood and ore tells you whether there is more or less than a minute ago. The people have two numbers: heads, then beds. If the first is larger, somebody is sleeping outside.' },
    { x: 19, y: 12.5, h: `${p.game('ui.quests')}.`, p: `What is wanted of you just now. “${p.game('ui.quest.show')}” takes you there.` },
    { x: 80, y: 10, h: 'Time of day and speed.', p: 'Pause, normal, double, fourfold. While the game is paused you may look but not touch.' },
    { x: 88.5, y: 73, h: `${p.game('ui.miracles')}.`, p: 'You can call rain from the very beginning, once there is enough mana. The dark button above belongs to your town.' },
    { x: 11.5, y: 88, h: 'Your creature.', p: 'Press the portrait to open its card. An exclamation mark means it is hungry or tired.' },
    { x: 88.5, y: 88, h: `${p.game('ui.build')}.`, p: 'Beside it is what your people wish for, meaning what they lack most. You can drag it straight into the land.' },
  ], 'Touch nothing for eight seconds and all of this fades to leave you the view. The first movement brings it back.')}`],
      ['Ten minutes, eight moves', 'Do not mind the clock too much. The order matters more.', `${p.steps([
    ['Minute 0: look around.', `Drag the ground to move around and zoom in on the houses. Find the field, forest and altar. Select a villager to see where they live and what they need.`],
    ['Minute 1: pull up two trees.', `Grab a tree and pull straight away to uproot it. Set it down at the village square. A mature tree gives you ${f.tree} wood. A villa costs ${f.villa}.`],
    ['Minute 2: the first villa.', `Open ${p.game('ui.build')} and drag the ${p.game('building.villa').toLowerCase()} next to a road, ideally on a hill. It adds ${f.beds} beds. A baby can only be born if there’s a spare bed.`],
    ['Minute 3: builders.', `Set two adults down beside the site to make them builders. A full crew of ${p.n(f.crew)} can finish the villa in ${f.time}.`],
    ['Minute 4: a farmer and a forester.', `Put one person by the field and another by the forest, within ${f.near} metres. Assigned workers are called disciples. They work at full speed, compared with ${f.free} per cent for volunteers. Each day a farmer grows ${f.farmer} food, enough for ${f.feeds} people. A forester gathers ${f.forester} wood.`],
    ['Minute 5: stroke the creature.', `Stroke your creature slowly when it helps out. About ${f.stroke} seconds of praise will teach it to do it again. Unfortunately, this works just as well when it raids a barn.`],
    ['Minute 6: a worshipper.', `Place someone beside the altar basin. While they pray, you get about one mana per second to spend on miracles. With breaks for meals and sleep, that’s just under two hundred a day.`],
    ['Minutes 7 to 10: another villa.', `Build a second villa before all the beds fill up. Away from fields and trees, put a man down within ${f.family} metres of a woman. As a family founder he doubles the chance of a birth in his household.`],
  ])}
${p.scene('heft-tree', 'The hand carries an uprooted tree across the meadow towards the town', 'Timber, delivered in person. Set it down at the village square and do not throw it: what flies in does not go into the store.')}
<p>It gets dark after a little over six minutes, and work stops for ${f.night}. Use the time to choose the next plot, or speed things up.</p>`],
      ['What goes wrong early on', '', `${p.beside(p.list([
    ['Dropping people.', 'If your hand is still moving when you let go, that is a throw. Somebody set down gently becomes a disciple. Somebody thrown lands on their nose, at best. Hold still, then let go.'],
    ['Making everybody a disciple.', 'Disciples do exactly what you told them, even when it has stopped making sense. Leave half of your people free. They go wherever hands are short and carry home whatever wood is lying about.'],
    ['Building too late.', `A child needs ${f.grown} minutes before it can work. A bed you lack today will be missing for a long time.`],
    ['Forgetting the field.', `Every mouth takes ${f.eats} food a day. A growing town soon outgrows its first field, and another one costs only ${f.field} wood.`],
  ]), p.mistake(`There is a basin in the middle of the altar. Whoever you put down there, within ${f.basin} metres of the centre, does not pray. They are sacrificed. You get a lot of mana at once, one villager less, and a reputation that takes some shaking off.`))}`],
      ['Good or evil?', 'You need not know yet.', `<p>Nobody asks about your morals in the first ten minutes. You are answering all the same: leave room between the homes, keep your people content and take in strangers, and you drift slowly upwards. Throw people or sacrifice them, and you go down fast. Both ways lead to the goal. Only dithering costs you, because it earns the benefits of neither. What counts for how much is in the chapter ${p.ch('sides', '“Good and evil”')}.</p>
${p.sides({ h: 'The gentle start', p: `Homes with some space between them, contented people, plenty of children. It begins slowly, but such a town soon keeps itself. Couples need a mood of at least ${f.sad}.`, pic: 'heft-villa-good', alt: p.game('building.villa') }, { h: 'The hard start', p: 'One sacrifice at the altar and your first miracle is paid for on the spot. You are also short of one pair of hands in the field, for good. Out of twenty people that is a steep price.', pic: 'heft-altar-evil', alt: p.game('building.altar') })}`],
      ['Where you should be now', 'A short check after ten minutes.', `${p.list([
    'The second number beside your people is larger than the first.',
    'The arrow beside the food does not point down.',
    'One farmer, one forester, one worshipper and two builders have their task from you. Everybody else is free.',
    'The next villa is going up, or the wood for it is ready.',
    'Your creature has been told at least once that you liked something.',
  ])}
${p.beside(`<p>If all of that is true the town will run by itself, and you can turn to whatever you came for. Good next steps are a pen for the creature (${p.b('pen', 'why so early?')}) and a second field. If something is missing, ${p.ch('goods', 'the chapter on resources')} helps with empty stores and ${p.ch('people', 'the one on people')} with long faces.</p>
<p>Saving takes care of itself. The game does it every minute, and there are three slots for moments you want to keep.</p>`, p.aside('And in free play?', `<p>There you begin with ${f.skirmish.people} people, ${f.skirmish.food} food, ${f.skirmish.wood} wood and <strong>${f.skirmish.tribute} tribute</strong>. The food lasts ${f.skirmish.lasts} days. The eight moves stay the same, with one more before them: spend some of that tribute. A well and a granary are never wrong, and ${p.ch('tribute', 'the chapter on tribute')} takes it from there.</p>`))}`],
    ],
  }),
};
