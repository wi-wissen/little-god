// Words of chapter 11. The shape of the text and what `f` and `p` are: ../kit.js. No number of the game is typed here.

export const de = {
  page: {
    title: 'Tribut in {name}: woher er kommt, was sich lohnt', description: 'Das Handbuch zu {name}, Kapitel 11: alle Wege zu Tribut, alle Preise in zwei Tabellen und eine Kaufreihenfolge, mit der du nichts verschwendest.',
    h: 'Tribut', intro: 'Mit Tribut schaltest du Baupläne frei. Hier siehst du, wie du ihn verdienst und welche Anschaffungen sich am Anfang lohnen.',
  },
  words: (f, p) => ({
    top: { alt: 'Viele Leute stehen auf den Stufen und vor den Säulen eines Tempels', caption: 'Der Tempel. Wenn du nur einen einzigen Bauplan kaufen dürftest, dann diesen.' },
    glance: [[f.price('temple'), 'kostet der Tempel, der beste Kauf im Spiel'], [f.wonder, 'gibt es für den ersten Wunderbau in jedem Land'], [f.aimsAll, 'steckt in den kleinen Zielen jedes Landes'], [f.all, 'würde es kosten, wirklich alles zu besitzen']],
    s: [
      ['Woher er kommt', 'Es gibt kein Einkommen. Tribut bekommt man für etwas, das man getan hat.', `${p.list([
    [`${p.game('ui.quests')}.`, 'Auf der Reise die wichtigste Quelle. Der gute und der böse Weg durch einen Auftrag werden gleich bezahlt, du musst also nicht aus Geldgründen grausam sein.'],
    ['Gewonnene Länder.', `Von ${f.won[0]} für das erste bis ${f.won[1]} für das letzte.`],
    [`${p.game('ui.trifles')}.`, 'Auf jeder Insel der Reise verstecken sich zwei, und niemand kündigt sie an; viel Tribut bringen sie nicht, aber wer die erste gefunden hat, sieht genauer hin.'],
    [`${p.game('ui.aims')}.`, `Kleine Ziele, die in jedem Land neu ausgezahlt werden, ob du sie kennst oder nicht. Sie stehen im Buch der Aufträge ganz unten, und hier:`],
  ])}
${p.table('Kleine Ziele und ihr Lohn', ['Ziel', { h: p.game('ui.tribute'), num: true }], f.aims, { sort: true })}
<p>Drei davon fallen dir nebenbei zu: zehn Beter, zehnmal derselbe Schmuck und eine Mauer rings um den Dorfplatz. Stell einfach zehn Lampen auf. Der Wunderbau dagegen verändert deine ganze Kasse, denn seine ${f.wonder} Tribut gibt es in jedem Land aufs Neue. Hast du den Bauplan einmal, verdient er sich mit jedem Land ein Stück weiter ab.</p>
<p>Im freien Spiel beginnst du mit ${f.start} Tribut, und danach kommen nur noch die kleinen Ziele.</p>`],
      ['So wird gekauft', '', `${p.beside('<p>Tipp oben auf die Zahl mit dem Stern, oder drück V. Der Laden sortiert von billig nach teuer. Ebenso gut kannst du im Baumenü ein Gebäude mit Schloss antippen, dann fragt das Spiel gleich nach.</p><p>Gekauft wird der Plan. Bauen darfst du das Gebäude danach, so oft du willst, bezahlst aber jedes Mal Holz und Erz. Ein teurer Plan ohne Erz im Lager ist also ein teures Bild an der Wand. Auf der Reise nimmst du alle Pläne und den Rest deines Tributs ins nächste Land mit.</p>' + `<p>Am Ende eines Landes darfst du dir außerdem Begleitung kaufen: die ${f.along.men.join(' bis ')} besten Leute eines Zugs mit ihrer Stufe (${f.along.each} Tribut je Kopf, jede weitere Stufe ${f.along.level} Prozent mehr), ein Katapult samt Mannschaft (${f.along.catapult}) und bis zu ${f.along.most} Einwohner. Der erste kostet ${f.along.first}, jeder weitere ${f.along.more} Prozent mehr.</p>`, p.aside('Das gibt es umsonst', `<p>Von Anfang an erlaubt: ${f.free.join(', ')}, dazu Straßen und das Wasserwunder.</p><p>Damit allein kommt man erstaunlich weit. Wer nur Villen gut setzt, gewinnt jedes frühe Dorf.</p>`))}
${p.screen('tribute', 'Der Laden für Baupläne mit Preisen', 'Der Laden. Was du schon besitzt, steht am Ende.')}`],
      ['Womit anfangen?', 'Eine Reihenfolge, die in fast jedem Land trägt.', `${p.steps([
    [`${p.b('temple')} (${f.price('temple')}).`, `${f.temple} Punkte Eindruck, gute Laune in der Nachbarschaft und ${f.flow} Prozent mehr Mana. Ein zweiter bringt noch ${f.temples}. Kein anderer Plan gibt so viel für sein Geld.`],
    [`${p.b('well')} (${f.price('well')}).`, 'Erfüllt ein Bedürfnis, das bis dahin leer bleibt, für die ganze Nachbarschaft.'],
    [`${p.b('granary')} (${f.price('granary')}).`, 'Sobald die Stadt größer ist als ihr Feld. Er spart dir Bauern, und Bauern sind Leute, die etwas anderes tun könnten.'],
    [`${p.b('university')} (${f.price('university')}) oder ${p.b('nursery')} (${f.price('nursery')}).`, `Die eine macht Felder und Betriebe daneben bis zu ${f.work} Prozent schneller, die andere bringt ${f.births} Prozent mehr Kinder. Die junge Stadt nimmt die Kinder, die alte den Fleiß.`],
    ['Dann das, was dieses Land verlangt.', `Heilung (${f.price('heal')}), wenn du Städte freundlich gewinnen willst. ${p.b('archery')} (${f.price('archery')}), wenn jemand mit Soldaten kommt. Die Rolle der Kreatur, die du wirklich nutzt.`],
  ])}
${p.mistake('Vieles billig kaufen. Fünf kleine Pläne kosten so viel wie ein Tempel und zwei Brunnen und bringen zusammen weniger. Spar lieber, bis der nächste gute Plan bezahlbar ist.')}
<p>Zwei Dinge klingen besser, als sie sind. Die ${p.b('hut')} kostet fast so viel Tribut wie ein Kornspeicher und bringt schlechte Laune. Die ${p.b('strongWall')} braucht nur, wer mit Katapulten belagert wird, und das kündigt sich an.</p>`],
      ['Alle Baupläne', 'Die letzte Spalte sagt, was ein Punkt Eindruck an Tribut kostet, wenn du das Gebäude einmal baust. Je kleiner, desto besser.', `${p.table('Alle Gebäude, die Tribut kosten', ['Gebäude', { h: p.game('ui.tribute'), num: true }, { h: 'Eindruck', num: true }, { h: 'Tribut je Punkt', num: true }], f.worth, { sort: true, find: 'Baupläne durchsuchen', long: true })}
<p class="small-print">Gerechnet ohne Lage, Straße und Bäume. Was die Gebäude außerdem können, zeigt ${p.ch('buildings', 'das Kapitel über alle Gebäude')}.</p>`],
      ['Alles Übrige', 'Wunder, Kunststücke der Hand, Lehrstunden für die Kreatur.', `${p.table('Wunder und Fähigkeiten, die Tribut kosten', ['Was', { h: p.game('ui.tribute'), num: true }], f.other, { sort: true, long: true })}
<p class="small-print">* erst nach der ersten Stufe. Wofür das alles gut ist: ${p.ch('miracles', 'Wunder')}, ${p.ch('hand', 'Hand')}, ${p.ch('creature', 'Kreatur')}.</p>`],
    ],
  }),
};

export const en = {
  page: {
    title: 'Tribute in {name}: where it comes from, what to buy', description: 'The {name} handbook, chapter 11: every way to earn tribute, every price in two tables, and an order of buying that wastes none of it.',
    h: 'Tribute', intro: 'Spend tribute to unlock building plans. Find out how to earn it and what to buy first.',
  },
  words: (f, p) => ({
    top: { alt: 'Many people stand on the steps and before the columns of a temple', caption: 'The temple. If you could buy only one plan in the whole game, it should be this one.' },
    glance: [[f.price('temple'), 'buys the temple, the best deal in the game'], [f.wonder, 'for the first wonder in every land'], [f.aimsAll, 'lie in the small goals of each land'], [f.all, 'is what it would cost to own simply everything']],
    s: [
      ['Where it comes from', 'There is no income. You get tribute for something you have done.', `${p.list([
    [`${p.game('ui.quests')}.`, 'The main source on the journey. The good and the evil way through a quest pay the same, so you never have to be cruel for the money.'],
    ['Lands you have won.', `From ${f.won[0]} for the first to ${f.won[1]} for the last.`],
    [`${p.game('ui.trifles')}.`, 'Two of them are hidden on every island of the journey, and nobody announces them; they do not bring much tribute, but once you have found the first one, you look more closely.'],
    [`${p.game('ui.aims')}.`, 'Small goals that are paid out anew in every land, whether you know them or not. They are at the very bottom of the quest book, and here:'],
  ])}
${p.table('Small goals and their reward', ['Goal', { h: p.game('ui.tribute'), num: true }], f.aims, { sort: true })}
<p>Three of these fall into your lap: ten worshippers, ten of the same ornament, and a wall all around the village square. Just put up ten lamps. The wonder, on the other hand, changes your finances altogether, since its ${f.wonder} tribute is paid again in every land. Once you own the plan, it earns back a little more of its price on each leg of the journey.</p>
<p>In free play you begin with ${f.start} tribute, and after that there are only the small goals.</p>`],
      ['How to buy', '', `${p.beside('<p>Tap the number with the star at the top, or press V. The shop goes from cheap to dear. You can just as well tap a locked building in the build menu, and the game will ask you there and then.</p><p>What you buy is the plan. From then on you may put the building up as often as you like, but you pay wood and ore each time. An expensive plan without ore in the store is an expensive picture on the wall. On the journey all your plans, and whatever tribute is left, come with you to the next land.</p>' + `<p>At the end of a land you may also pay for company: the best ${f.along.men.join(' to ')} men of one platoon with their level (${f.along.each} tribute a head, ${f.along.level} per cent more for each further level), a catapult with its crew (${f.along.catapult}) and up to ${f.along.most} inhabitants. The first costs ${f.along.first}, each further one ${f.along.more} per cent more.</p>`, p.aside('What you get for nothing', `<p>Allowed from the very beginning: ${f.free.join(', ')}, as well as roads and the water miracle.</p><p>This alone will take you surprisingly far. Place your villas well and you win any early village.</p>`))}
${p.screen('tribute', 'The shop for plans with their prices', 'The shop. What you already own is at the end.')}`],
      ['Where to begin?', 'An order that works in almost any land.', `${p.steps([
    [`${p.b('temple')} (${f.price('temple')}).`, `${f.temple} points of impressiveness, a better mood all around and ${f.flow} per cent more mana. A second one still gives ${f.temples}. No other plan does as much for the money.`],
    [`${p.b('well')} (${f.price('well')}).`, 'Meets a need that stays empty until then, for the whole neighbourhood.'],
    [`${p.b('granary')} (${f.price('granary')}).`, 'As soon as the town has outgrown its field. It saves you farmers, and farmers are people who could be doing something else.'],
    [`${p.b('university')} (${f.price('university')}) or ${p.b('nursery')} (${f.price('nursery')}).`, `One makes fields and workshops next door up to ${f.work} per cent faster, the other brings ${f.births} per cent more children. A young town takes the children, an old one the work.`],
    ['Then whatever this land demands.', `Healing (${f.price('heal')}) if you want to win towns by kindness. The ${p.b('archery')} (${f.price('archery')}) if somebody turns up with soldiers. The one role of the creature that you really use.`],
  ])}
${p.mistake('Buying a lot of cheap things. Five small plans cost as much as a temple and two wells, and do less between them. Better to save until you can afford the next good one.')}
<p>Two things sound better than they are. The ${p.b('hut')} costs nearly as much tribute as a granary and brings a bad mood. The ${p.b('strongWall')} is only for those besieged by catapults, and you will see those coming.</p>`],
      ['All plans', 'The last column is what one point of impressiveness costs in tribute if you put the building up once. The smaller, the better.', `${p.table('All buildings that cost tribute', ['Building', { h: p.game('ui.tribute'), num: true }, { h: 'Impressiveness', num: true }, { h: 'Tribute per point', num: true }], f.worth, { sort: true, find: 'Search the plans', long: true })}
<p class="small-print">Without the value of the spot, the road and the trees. What else the buildings do is in ${p.ch('buildings', 'the chapter on all buildings')}.</p>`],
      ['Everything else', 'Miracles, tricks of the hand, lessons for the creature.', `${p.table('Miracles and abilities that cost tribute', ['What', { h: p.game('ui.tribute'), num: true }], f.other, { sort: true, long: true })}
<p class="small-print">* only after the first level. What all this is good for: ${p.ch('miracles', 'miracles')}, ${p.ch('hand', 'the hand')}, ${p.ch('creature', 'the creature')}.</p>`],
    ],
  }),
};
