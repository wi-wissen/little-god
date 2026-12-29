// Words of chapter 3. The shape of the text and what `f` and `p` are: ../kit.js. No number of the game is typed here.

export const de = {
  page: {
    title: 'Stadt und Bewohner in {name}: Laune, Arbeit, Kinder', description: 'Das Handbuch zu {name}, Kapitel 3: was deine Leute brauchen, wer was arbeitet, woher Kinder kommen und warum eine Stadt manchmal einfach nicht wächst.',
    h: 'Stadt und Bewohner', intro: 'Was deine Bewohner brauchen, wie du ihnen Arbeit gibst und warum manchmal trotz voller Speicher niemand zuzieht.',
  },
  words: (f, p) => ({
    top: { alt: 'Abends auf dem Dorfplatz: Leute stehen beisammen, viele mit einer Laterne in der Hand, hinter ihnen erleuchtete Fenster', caption: 'Feierabend. Wer jetzt noch draußen steht, tankt Vergnügen für morgen.' },
    glance: [[`${f.adult} Minuten`, 'vergehen, bis ein Kind mit anpackt'], [`${f.about} Minuten`, 'braucht ein Paar ungefähr für ein Kind'], [f.eats, 'Nahrung isst jeder am Tag, ob groß oder klein'], [`${f.free} %`, 'leistet, wer keine feste Aufgabe von dir hat']],
    s: [
      ['Sechs Bedürfnisse', 'Tippst du jemanden an, siehst du sechs Balken. Sie bestimmen, wie zufrieden er ist, und zwei davon zählen dreifach.', `${p.table('Bedürfnisse der Bewohner', ['Bedürfnis', 'Hält', 'Was ihn füllt', 'Zählt'], [
    [p.game('ui.need.food'), `${f.lasts.food} Tag`, 'Lager am Dorfplatz oder ein Stapel in der Nähe', 'dreifach'], [p.game('ui.need.home'), 'solange ein Dach da ist', 'ein eigenes Bett', 'dreifach'], [p.game('ui.need.rest'), `${f.lasts.rest} Tage`, 'eine Nacht im Bett, im Gras dauert es doppelt so lang', 'einfach'],
    [p.game('ui.need.care'), `${f.lasts.care} Tage`, `${p.b('well')}, ${p.b('nameWell')} oder ${p.b('baths')}`, 'einfach'], [p.game('ui.need.fun'), `${f.lasts.fun} Tage`, `${p.b('centre')}, ${p.b('tavern')}, Märkte, ${p.b('amphitheatre')}`, 'einfach'], [p.game('ui.need.faith'), `${f.lasts.faith} Tage`, `Besuch an ${p.b('altar')} oder ${p.b('temple')}`, 'einfach'],
  ])}
<p>Praktisch heißt das: Erst essen, dann Betten, dann alles andere. Eine satte Stadt ohne Bad ist zufriedener als eine hungrige mit Amphitheater. Sind alle satt und unter Dach, bringt der Brunnen am meisten, denn Pflege ist das einzige Bedürfnis, für das es am Anfang noch gar kein Gebäude gibt. Er kostet ${f.well} Tribut.</p>
<p>Ob ein Gebäude jemanden erreicht, hängt an seinem Bett, nicht an seinem Arbeitsplatz. Ein Wohnviertel am Waldrand braucht deshalb seinen eigenen Brunnen, auch wenn die Leute jeden Morgen an dem in der Stadtmitte vorbeilaufen. Wer kein Zuhause hat, für den zählt der Dorfplatz.</p>
${p.scene('heft-comfort', 'Leute zwischen der Schenke mit ihrem großen Fass und dem Becken des Bades', 'Links Vergnügen, rechts Pflege. In dieser Straße sind zwei Balken auf einmal voll.')}`],
      ['Laune', '', `<p>Aus den sechs Balken wird eine Zahl von 0 bis 100. Dazu kommen höchstens ${f.P.surround.limit} Punkte nach oben oder unten für die Umgebung des Hauses: schöne Dinge in der Nähe, eine Straße vor der Tür (+${f.roadMood}), zu enge Nachbarn, ein Betrieb nebenan. Drei Schwellen solltest du kennen:</p>
${p.list([
    [`Unter ${f.P.riotBelow}:`, 'Die Arbeit geht nur noch halb so schnell voran. Im Spiel heißt das Aufruhr, aber es fliegen keine Steine, es wird nur sehr zäh. Am ehesten merkst du es an Baustellen, die einfach nicht fertig werden.'],
    [`Unter ${f.P.childMood}:`, 'Keine Kinder, und Beter bringen nur halb so viel Mana.'],
    [`Über ${f.P.joyAbove}:`, `Unter einem guten Gott arbeitet jeder ${f.joy} Prozent mehr. Ein böser bekommt davon nichts, er muss andere Mittel finden.`],
  ])}
${p.tip('Sinkt die Laune und du weißt nicht, warum, tipp auf den Dorfplatz. Die Karte zeigt alle Bedürfnisse der Stadt nebeneinander, und das mit dem kürzesten Balken ist die Antwort.')}
${p.screen('town', 'Die Karte der Stadt mit Wunsch, Eindruck, Bedürfnissen und Vorräten', 'Die Karte der Stadt. Oben der größte Wunsch, darunter alles, was ihn erklärt.')}`],
      ['Ein Tag in der Stadt', '', `<p>Ein Tag dauert ${f.day} Minuten. Gearbeitet wird vom Morgen an, unterbrochen von Mahlzeiten und kurzen Wegen. Nach gut fünf Minuten beginnt der Abend, dann ziehen die Leute dorthin, wo etwas los ist. Die Nacht dauert ${f.night}, und in ihr steht die Stadt still. Nur deine Soldaten halten Wache, und du.</p>
<p>Für dich folgt daraus eine kleine Regel: Verteil neue Aufgaben morgens. Wer abends an eine Baustelle gesetzt wird, sieht sie sich höflich an und geht dann schlafen.</p>`],
      ['Wer was arbeitet', 'Leute haben eine Aufgabe von dir, oder sie suchen sich selbst eine.', `<p>Setzt du einen Erwachsenen sanft neben etwas ab, wird er <strong>Jünger</strong> und bleibt dabei. Der Abstand darf bis zu ${f.near} Meter betragen. Was er wird, entscheidet der Ort:</p>
${p.table('Aufgaben für Jünger', ['Absetzen neben', 'Er wird', 'Und bringt am Tag'], [
    ['einem Feld', p.game('job.farmer'), `${f.jobs.farmer} Nahrung`], ['einem Baum', p.game('job.forester'), `${f.jobs.forester} Holz`], ['einem Erzfelsen oder einer Mine', p.game('job.miner'), `${f.jobs.miner} Erz`], ['einer Baustelle oder einem beschädigten Haus', p.game('job.builder'), 'ein fertiges Haus, solange es etwas zu bauen gibt'],
    ['Altar, Tempel oder Wunderbau', p.game('job.worshipper'), 'knapp 200 Mana'], ['Kornspeicher, Sägewerk oder Schmelze', p.game('job.refiner'), `${f.refiner} Prozent mehr für alle im Umkreis`], [`einem Menschen des anderen Geschlechts, höchstens ${f.family} Meter`, p.game('job.breeder'), 'Kinder, siehe unten'],
  ])}
<p>Alle übrigen sind frei. Sie schaffen nur ${f.free} Prozent, dafür denken sie mit: Droht Hunger, gehen sie aufs Feld, liegt Holz herum, tragen sie es heim, fehlt eine Hand am Bau, sind sie da. Jünger tun das nicht. Sie stehen auch dann noch am Feld, wenn das Lager überläuft und das Haus nebenan brennt.</p>
${p.beside(`<p>Deshalb das Rezept für fast jede Lage: <strong>Bauern und Beter fest, der Rest frei.</strong> Essen braucht man immer, und beten tut von selbst kaum jemand genug. Holz und Erz dagegen brauchst du in Schüben. Dafür setzt du Leute kurz ein und entlässt sie wieder, indem du sie direkt auf den Dorfplatz stellst.</p>
<p>Ist die Arbeit aufgebraucht, sucht ein Jünger im Umkreis von ${f.again} Metern dieselbe noch einmal. Findet er nichts, ist er wieder frei. Förster und Bergleute wandern so mit der Zeit ganz ohne dein Zutun von der Stadt weg, und ihre Wege werden lang. Schau ab und zu nach ihnen.</p>`, p.mistake('Wer ein Paar gründen will und daneben ein Feld hat, bekommt zwei Bauern. Die Arbeit zieht stärker als die Liebe. Setz Paare auf eine freie Wiese.'))}
${p.scene('heft-work', 'Bauern stehen bis zur Hüfte im reifen Korn, einige mit einem hellen Zeichen über dem Kopf', 'Das helle Zeichen über dem Kopf tragen nur Leute, die ihre Aufgabe von dir haben. Alle anderen helfen gerade freiwillig aus.')}`],
      ['Woher die Kinder kommen', 'Eine Stadt wächst auf zwei Wegen. Der andere steht im Kapitel über Eindruck.', `<p>Es braucht ein Haus mit einem Mann, einer Frau und einem freien Bett. Eine besondere Neigung ist nicht nötig, wohl aber eine Laune von wenigstens ${f.P.childMood} und genug Schlaf. Dann kommt etwa alle ${f.about} Minuten ein Kind. Sinkt die Laune, hält das nur an und verfällt nicht.</p>
${p.list([
    ['Familiengründer', 'verdoppeln das Tempo in ihrem Haus. Dafür arbeiten sie sonst nichts, ihr Partner schon. Zwei oder drei davon genügen für eine junge Stadt.'],
    [p.b('nursery'), `bringt ${f.nursery} Prozent mehr Kinder im Umkreis, lässt sie ${f.grow === 50 ? 'anderthalbmal' : `${1 + f.grow / 100}-mal`} so schnell groß werden und nimmt den Müttern die Kleinen ab, die sonst hinter ihnen herlaufen und sie aufhalten.`],
    [p.b('fertility'), `legt ${f.fertility} Prozent drauf und sieht unter einem bösen Gott aus wie eine Drohung.`],
    [p.b('tavern'), `sorgt für ${f.tavern} Prozent mehr. Niemand fragt nach.`],
  ])}
<p>Rechne mit der Verzögerung. Ein Kind isst vom ersten Tag an mit und braucht ein Bett, arbeitet aber erst nach ${f.adult} Minuten. Wer auf einmal viele Häuser baut, bekommt also zuerst eine Welle von Essern und viel später eine Welle von Bauern. Bau die Felder vor den Villen.</p>`],
      ['Betten', '', `<p>Freie Betten vergeben sich von allein, erst an Erwachsene, dann an Kinder, möglichst zu ihrer Mutter. Du musst niemanden einquartieren. Bleibt jemand übrig, schläft er am Dorfplatz im Gras, wird übellaunig und kostet deine Stadt ${f.homeless} Punkte Eindruck. Umgekehrt schaden leere Betten nicht. Halt immer ein Haus Vorsprung.</p>
<p>Zu eng wird es auch: Ab dem siebten Haus im Umkreis von ${f.crowdNear} Metern fühlen sich die Nachbarn eingepfercht. Welches Haus sich wofür eignet, steht bei ${p.ch('buildings', 'den Gebäuden', 'haeuser-zum-wohnen')}.</p>`],
      ['Straßen', '', `<p>Sie kosten nichts, und auf ihnen läuft jeder ${f.road} Prozent schneller. Das klingt nach Kosmetik. Ein Bauer verbringt aber einen guten Teil des Tages mit einem Korb auf dem Rücken, und ein Haus an der Straße hat bessere Laune und macht ${f.roadImpress} Punkte mehr Eindruck. Zieh die erste vom Dorfplatz durch das Wohnviertel zum Feld. Trampelpfade, die von selbst entstehen, sind nur hübsch.</p>`],
      ['Alt werden und sterben', '', `<p>Ein Jahr dauert ${f.year} Minuten. Mit ${f.years.adult} ist man erwachsen, mit ${f.years.old} alt, mit ${f.years.die} ist Schluss, in deiner Zeit nach ${f.die} Minuten. Alte legen die Arbeit nieder, setzen sich auf den Dorfplatz, essen aber weiter und behalten ihr Bett. Ein ${p.b('retirement')} macht sie glücklich, nötig ist es nicht.</p>
<p>Wie lange jemand lebt, hängt auch davon ab, wie. Jeder Tag mit einer Laune über ${f.joyAbove} schenkt ihm ein Jahr, höchstens ${f.span.most}. Jeder Tag unter ${f.span.below} oder neben Strafpfahl, Gefängnis oder Folterhöhle nimmt ihm ${f.span.harsh === -2 ? 'zwei' : -f.span.harsh}, höchstens ${-f.span.least}.</p>
<p>Krankheiten gibt es nicht. Hunger schon: ${f.starve} Tage ohne Essen hält jeder aus, danach geht es langsam bergab, und nach weiteren ${f.more} Tagen ist es vorbei. Das ist viel Zeit. Wer Leute verhungern lässt, hat sehr lange weggesehen.</p>
<p>Ein Toter bleibt ${f.corpse} Minuten liegen und verdirbt den Nachbarn die Laune. Ein ${p.b('graveyard')} räumt nach ${f.buried} auf. Nach einem Krieg mitten in der Stadt lohnt er sich sofort, vorher selten.</p>`],
      ['Wenn die Stadt nicht wächst', 'Vier Ursachen, der Reihe nach zu prüfen.', `${p.steps([
    ['Kein freies Bett?', 'Der häufigste Grund. Vergleich die beiden Zahlen bei den Bewohnern.'], ['Laune zu niedrig?', `Unter ${f.P.childMood} bleibt der Nachwuchs aus. Schau auf die Karte der Stadt, was fehlt.`], ['Zu viele Alte?', 'Eine Stadt, die lange stillstand, vergreist. Neue Häuser helfen, aber erst in einer halben Stunde.'], ['Ziehen Leute weg?', `Wer mit gepackten Sachen und Fahne nach draußen läuft, geht zu einem Gott, der mehr Eindruck macht. Dann hilft nur ${p.ch('impress', 'mehr Eindruck')}.`],
  ])}
<p>Größe ist kein Selbstzweck, aber sie zahlt sich aus. Ab ${f.town} Bewohnern fasst dein Mana-Speicher doppelt so viel, ab ${f.city} dreimal so viel, und für ${f.aims.people75.goal}, ${f.aims.people150.goal}, ${f.aims.people300.goal}, ${f.aims.people500.goal} und ${p.n(f.aims.people1000.goal)} Menschen gibt es Tribut.</p>`],
    ],
  }),
};

export const en = {
  page: {
    title: 'Town and people in {name}: mood, work, children', description: 'The {name} handbook, chapter 3: what your people need, who does which work, where children come from, and why a town sometimes simply refuses to grow.',
    h: 'Town and people', intro: 'Find out what your people need, how to give them jobs and why a full store doesn’t always mean a growing town.',
  },
  words: (f, p) => ({
    top: { alt: 'Evening in the village square: people stand together, many with a lantern in their hand, lit windows behind them', caption: 'After work. Whoever is out here now is stocking up on fun for tomorrow.' },
    glance: [[`${f.adult} minutes`, 'pass before a child lends a hand'], [`${f.about} minutes`, 'or so is what a couple needs for a child'], [f.eats, 'food a day for everybody, large or small'], [`${f.free}%`, 'is the pace of those without a task from you']],
    s: [
      ['Six needs', 'Tap somebody and you see six bars. They decide how content that person is, and two of them count three times.', `${p.table('What people need', ['Need', 'Lasts', 'What fills it', 'Counts'], [
    [p.game('ui.need.food'), `${f.lasts.food} day`, 'the store at the village square, or a pile nearby', 'three times'], [p.game('ui.need.home'), 'as long as there is a roof', 'a bed of their own', 'three times'], [p.game('ui.need.rest'), `${f.lasts.rest} days`, 'a night in bed; on the grass it takes twice as long', 'once'],
    [p.game('ui.need.care'), `${f.lasts.care} days`, `${p.b('well')}, ${p.b('nameWell')} or ${p.b('baths')}`, 'once'], [p.game('ui.need.fun'), `${f.lasts.fun} days`, `${p.b('centre')}, ${p.b('tavern')}, markets, ${p.b('amphitheatre')}`, 'once'], [p.game('ui.need.faith'), `${f.lasts.faith} days`, `a visit to an ${p.b('altar')} or ${p.b('temple')}`, 'once'],
  ])}
<p>In practice: food first, then beds, then the rest. A well-fed town without baths is happier than a hungry one with an amphitheatre. Once both are settled a well does the most good, because care is the one need that no building covers at the start. It costs ${f.well} tribute.</p>
<p>Whether a building reaches somebody depends on where they sleep, not on where they work. Homes at the edge of the wood need a well of their own, even if their people walk past the one in town every morning. For those without a home it is the village square that counts.</p>
${p.scene('heft-comfort', 'People between the tavern with its large barrel and the pool of the baths', 'Fun on the left, care on the right. In this street two bars fill up at once.')}`],
      ['Mood', '', `<p>The six bars add up to a number from 0 to 100. The surroundings of the home then add or take ${f.P.surround.limit} points at most: pretty things nearby, a road at the door (+${f.roadMood}), neighbours too close, a workshop next to the bedroom. Three marks are worth remembering:</p>
${p.list([
    [`Below ${f.P.riotBelow}:`, 'work goes at half speed. The game calls this a riot, but nobody throws stones. Things simply stop happening, and the first sign is usually a building site where nothing moves.'],
    [`Below ${f.P.childMood}:`, 'no children, and worshippers bring in half the mana.'],
    [`Above ${f.P.joyAbove}:`, `under a good god everybody works ${f.joy} per cent more. An evil god gets nothing of the sort and has to find other means.`],
  ])}
${p.tip('If the mood sinks and you cannot tell why, tap the village square. Its card shows all needs of the town side by side, and the shortest bar is your answer.')}
${p.screen('town', 'The card of the town with its wish, impressiveness, needs and stores', 'The card of the town: its greatest wish at the top, and below it everything that explains the wish.')}`],
      ['A day in town', '', `<p>A day takes ${f.day} minutes. People work from the morning on, with breaks for meals and errands. Evening begins after a little more than five minutes, and they drift to wherever there is something going on. Night lasts ${f.night}, and the town stands still. Only your soldiers keep watch, and you.</p>
<p>One small rule follows from this: hand out new tasks in the morning. Somebody put beside a building site in the evening will give it a polite look and go to bed.</p>`],
      ['Who does what', 'People have a task from you, or they find one themselves.', `<p>Set an adult down gently beside something, and they become a <strong>disciple</strong> and stay with it. Up to ${f.near} metres will do. What they become depends on the place:</p>
${p.table('Tasks for disciples', ['Set down beside', 'They become', 'And bring in a day'], [
    ['a field', p.game('job.farmer'), `${f.jobs.farmer} food`], ['a tree', p.game('job.forester'), `${f.jobs.forester} wood`], ['a rock with ore, or a mine', p.game('job.miner'), `${f.jobs.miner} ore`], ['a building site or a damaged house', p.game('job.builder'), 'a finished house, as long as there is something to build'],
    ['an altar, a temple or a wonder', p.game('job.worshipper'), 'a little under 200 mana'], ['a granary, sawmill or smelter', p.game('job.refiner'), `${f.refiner} per cent more for everybody around`], [`a person of the other sex, within ${f.family} metres`, p.game('job.breeder'), 'children, see below'],
  ])}
<p>Everybody else is free. They manage only ${f.free} per cent, but they use their heads: if hunger threatens they go to the fields, if wood is lying about they carry it home, if a site lacks a hand they are there. Disciples do none of that. They will still be standing in the field when the store is overflowing and the house next door is on fire.</p>
${p.beside(`<p>Hence the recipe for almost any situation: <strong>fix your farmers and worshippers, leave the others free.</strong> Food is always needed, and hardly anybody prays enough of their own accord. Wood and ore you need in bursts. Put people on them for a while, then dismiss them by setting them down right at the village square.</p>
<p>When the work runs out, a disciple looks for more of the same within ${f.again} metres, and is free again if there is none. This is how foresters and miners slowly drift away from town without any help from you, while their walks grow longer and longer. Look in on them now and then.</p>`, p.mistake('Put two people together next to a field and you get two farmers, not a family. Work pulls harder than love. Take couples to an empty meadow.'))}
${p.scene('heft-work', 'Farmers stand waist-deep in ripe grain, some with a bright sign above their heads', 'Only people with a task from you carry the bright sign above their heads. The others are helping out of their own accord.')}`],
      ['Where children come from', 'A town grows in two ways. The other one is in the chapter on impressiveness.', `<p>It takes a home with a man, a woman and a free bed. No special affection is needed, but a mood of at least ${f.P.childMood} is, and enough sleep. Then there is a child about every ${f.about} minutes. If the mood sinks, this only pauses and nothing is lost.</p>
${p.list([
    ['Family founders', 'double the pace in their own home. They do no other work, though their partner does. Two or three of them are plenty for a young town.'],
    [p.b('nursery'), `brings ${f.nursery} per cent more children around it, lets them grow up ${f.grow} per cent faster, and takes the small ones off their mothers, who are otherwise slowed down by them.`],
    [p.b('fertility'), `adds ${f.fertility} per cent, and under an evil god looks like a threat.`],
    [p.b('tavern'), `accounts for another ${f.tavern} per cent. Nobody asks.`],
  ])}
<p>Allow for the delay. A child eats from day one and needs a bed, but works only after ${f.adult} minutes. If you put up many homes at once, you will first get a wave of eaters and much later a wave of farmers. Lay out the fields before the villas.</p>`],
      ['Beds', '', `<p>Free beds are taken without your help, by adults first, then by children, close to their mother where possible. You need not billet anybody. Those left over sleep on the grass at the village square, turn sour and cost your town ${f.homeless} points of impressiveness each. Empty beds, on the other hand, do no harm. Always stay one house ahead.</p>
<p>It can get too crowded as well: from the seventh home within ${f.crowdNear} metres on, neighbours feel penned in. Which home is good for what is explained ${p.ch('buildings', 'with the buildings', 'homes')}.</p>`],
      ['Roads', '', `<p>They cost nothing, and everybody walks ${f.road} per cent faster on them. That may sound like decoration. But farmers spend a good part of the day with baskets on their backs, and a home by the road is in a better mood and adds ${f.roadImpress} points of impressiveness. Draw your first one from the village square through the homes to the field. The footpaths that appear by themselves are only pretty.</p>`],
      ['Growing old and dying', '', `<p>A year takes ${f.year} minutes. People come of age at ${f.years.adult}, are old at ${f.years.old}, and at ${f.years.die} it is over, which in your time is after ${f.die} minutes. The old lay down their work and sit by the village square, but go on eating and keep their bed. A ${p.b('retirement')} makes them happy. It is not a necessity.</p>
<p>How long people live also depends on how. Every day with a mood above ${f.joyAbove} gives them a year, up to ${f.span.most}. Every day below ${f.span.below}, or next to a pillory, a prison or a torture cave, takes ${f.span.harsh === -2 ? 'two' : -f.span.harsh} away, up to ${-f.span.least}.</p>
<p>There are no diseases. There is hunger: anybody can bear ${f.starve} days without food, then things go slowly downhill, and after another ${f.more} days it is over. That is a long time. Whoever lets people starve has been looking away for quite a while.</p>
<p>The dead lie where they fell for ${f.corpse} minutes and spoil the mood of the neighbours. A ${p.b('graveyard')} clears up within ${f.buried}. After a war in the middle of town it pays at once, before that rarely.</p>`],
      ['When the town will not grow', 'Four causes, to be checked in this order.', `${p.steps([
    ['No free bed?', 'The usual reason. Compare the two numbers beside your people.'], ['Mood too low?', `Below ${f.P.childMood} there are no children. The card of the town tells you what is missing.`], ['Too many old people?', 'A town that has stood still for long grows grey. New homes will help, but only half an hour from now.'], ['Are people leaving?', `Those who walk off with a bundle and a flag are moving to a god who makes a greater impression. The only cure is ${p.ch('impress', 'to be more impressive')}.`],
  ])}
<p>Size is not an end in itself, but it pays. From ${f.town} people on your store of mana holds twice as much, from ${f.city} three times, and there is tribute for ${f.aims.people75.goal}, ${f.aims.people150.goal}, ${f.aims.people300.goal}, ${f.aims.people500.goal} and ${p.n(f.aims.people1000.goal)} people.</p>`],
    ],
  }),
};
