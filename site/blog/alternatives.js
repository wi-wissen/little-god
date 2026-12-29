// Guide to god games one can play today. Facts about other games are read on the linked pages (stores, reviews, notes of the developers), state December 2026: look again before changing the date in the text.
// Prices: regular price on Steam in Germany, rounded. Shares: from the store page of each game; where Steam shows only one language, the English one.
import { esc, pic } from '../html.js';
import { article, shot, box, pull, table } from './article.js';

const out = (name, url) => `<a class="out" rel="noopener" href="${url}">${name}</a>`;
const steam = (name, id) => out(name, `https://store.steampowered.com/app/${id}/`), notes = (name, id) => out(name, `https://store.steampowered.com/news/app/${id}`);
const VGC = out('Video Games Chronicle', 'https://www.videogameschronicle.com/review/masters-of-albion-review/'), PCG = out('PC Gamer', 'https://www.pcgamer.com/games/strategy/masters-of-albion-peter-molyneuxs-final-game-just-got-a-huge-update-and-vigorous-lips-pursed-nodding-of-approval-suddenly-the-old-god-game-magic-is-back/');
const PCGDE = out('PC Games', 'https://www.pcgames.de/Fata-Deum-Spiel-75397/Specials/Deutsche-Goetter-Sim-will-Black-und-White-beerben-unser-Early-Access-Fazit-1482507/2/'), NL = out('Nintendo Life', 'https://www.nintendolife.com/reviews/switch-eshop/the-wandering-village'), WB = out('PC Gamer', 'https://pcgamer.com/super-worldbox-impressions');
const OC = out('OpenCritic', 'https://opencritic.com/game/16105/the-universim/reviews'), GG = out('GameGrin', 'https://www.gamegrin.com/reviews/reus-2-review'), JDR = out('Jump Dash Roll', 'https://www.jumpdashroll.com/article/sintopia-review'), GOG = out('GOG', 'https://www.gog.com/en/game/populous_the_beginning');
const GODUS = (w) => out(w, 'https://www.pcgamer.com/godus-is-deadus-peter-molyneuxs-controversial-godus-games-are-finally-being-taken-off-steam'), OPEN = (w) => out(w, 'https://www.gamingonlinux.com/2024/09/black-white-2001-open-source-game-engine-sees-a-first-release/');

const STORY = {
  de: (c) => `
<p>Frag drei Leute, was sie an Black &amp; White 2 vermissen, und du bekommst drei verschiedene Spiele beschrieben. Der Erste redet von der Hand, mit der er Felsen warf. Die Zweite von ihrer Kuh. Der Dritte wollte nur in Ruhe eine Stadt bauen und erzählt dann doch, wie er die Nachbarn mit Feuer bewarf. Deshalb taugen Listen mit den zehn besten Götterspielen so wenig. Sie sortieren nach Rang, dabei müssten sie nach Sehnsucht sortieren.</p>
<p>Genau das tun wir hier. Ein Hinweis vorweg: Eines der neun Spiele ist unser eigenes. Es steht gleich am Anfang, weil es sich Black &amp; White 2 am deutlichsten zum Vorbild nimmt, und es ist gekennzeichnet. Die anderen haben wir nicht selbst getestet, sondern anhand von Kritiken, Shopseiten und Entwicklernotizen verglichen, Stand Dezember 2026.</p>
<h2>Wenn dir das Ganze fehlt</h2>
<h3>{name} (unser Spiel)</h3>
<p>Hier sind wir Partei, also halten wir uns an das, was sich nachzählen lässt. {name} ist von allen neun am deutlichsten von Black &amp; White 2 inspiriert. Eine Hand, die Bäume ausreißt und Felsen wirft. Eine Kreatur, die dir alles nachmacht, bis sie zum Riesen herangewachsen ist. Ein Einfluss, der nur mit deiner Stadt wächst. Gebete, die zu Mana werden, Wunder, die du in die Luft malst, und Tribut, der nie für alles reicht. Eine fremde Stadt gewinnst du mit Schönheit oder mit Katapulten. Jedes andere Spiel in dieser Liste hat ein paar dieser Teile. Alle zusammen haben wir in keinem gefunden.</p>
<p>Eine Kopie ist es deshalb nicht. Welt, Völker und Geschichte sind eigene, und als Gegner treten dir drei Götter mit eigenen Kreaturen entgegen. Es läuft kostenlos im Browser, auch auf dem Handy.</p>
${shot(c, 'sail-blossom', 'Die Blütenküste in {name}. Hier wohnt Ioshi. Sie will nicht kämpfen, sondern schöner sein als du.')}
<p>Was dagegen spricht? Es gibt noch keine Stimmen, nur Text. Kein Magazin hat es bisher getestet, du musst uns also glauben oder selbst nachsehen. Spielstände liegen in deinem Browser und verschwinden, wenn du dessen Daten löschst. Und in den Einzelteilen sind andere oft besser: Masters of Albion lässt dich durch die eigenen Straßen laufen, WorldBox hat die größeren Einfälle, Reus 2 die klügeren Rätsel. Wie nah wir am Klassiker sind und wo er uns voraus ist, steht im <a href="${c.to('compare')}">direkten Vergleich</a>.</p>
<h2>Wenn dir die Hand fehlt</h2>
<h3>Masters of Albion</h3>
<p>Der prominenteste Kandidat kommt von Peter Molyneux selbst. Tagsüber baust du Städte und lässt Waren herstellen, nachts wehrst du Untote ab, und über allem schwebt wieder eine Hand. Zum Start im April 2026 gab ${VGC} 4 von 5 Punkten, wunderte sich aber, dass diese Hand keine Bäume ausreißen kann. ${PCG} fand das Spiel anfangs zu dünn, um es zu empfehlen, und änderte seine Meinung nach dem großen Oktober-Update: höhere Bildrate, spannendere Nächte, eine Hand, die mehr anfassen darf.</p>
<p>Fertig ist es trotzdem nicht. Der ${steam('Early Access', 3165650)} soll etwa ein Jahr dauern und umfasst das erste Kapitel. Dafür kannst du in deine Leute hineinschlüpfen und durch ihre Gassen laufen. Wer Humor, Fable-Flair und Produktionsketten mag, fängt hier an. Wer ein Tier großziehen will, liest weiter.</p>
<h3>Fata Deum</h3>
<p>Das deutsche Fata Deum liest sich auf dem Papier wie die Antwort auf alle Gebete: Anhänger packen, rivalisierende Götter ausstechen, Land und Leute gut oder böse prägen. ${PCGDE} war im September 2025 trotzdem ernüchtert. Zu gleichförmig, keine Kampagne und vor allem keine Kreatur. Seitdem haben die Entwickler ${notes('fleißig nachgelegt', 1330360)}. Wunder lassen sich inzwischen auf den Boden malen, und seit August greift statt eines Mauszeigers eine echte Götterhand ins Geschehen. Eine Kreatur oder Kampagne haben wir in den Notizen bis Dezember nicht gefunden. Wie es sich zu unserem Spiel verhält, steht im <a href="${c.to('fatadeum')}">Vergleich mit Fata Deum</a>.</p>
<p>Auf Steam sind 60 Prozent der Rezensionen positiv. Das ist ein Spiel für Leute, die gern beim Wachsen zusehen und Lücken verzeihen. Alle anderen setzen es auf die Wunschliste.</p>
<h2>Wenn dir das Tier fehlt</h2>
<h3>The Wandering Village</h3>
<p>Hier ist das Tier so groß, dass dein Dorf auf seinem Rücken steht. Onbu trottet durch eine vergiftete Welt, und du kannst ihn füttern, streicheln und mit einem riesigen Horn lenken, sofern er dir vertraut. Du kannst ihn aber auch züchtigen und ihm Körpersäfte abzapfen. ${NL} beschreibt beide Wege, gibt 7 von 10 und bemängelt die dünne Geschichte und die geringe Auswahl an Gebäuden.</p>
<p>Ein Götterspiel ist das streng genommen nicht. Du bist Dorfvorsteher und wirfst keine Felsen. Aber das Gefühl, mit einem riesigen Wesen verhandeln zu müssen, trifft kaum ein anderes so gut. Und es ist seit Juli 2025 ${steam('fertig', 1121640)}, was in dieser Liste schon als Tugend gilt.</p>
${pull('Listen sortieren nach Rang. Sie müssten nach Sehnsucht sortieren.')}
<h2>Wenn dir das Volk fehlt</h2>
<h3>WorldBox</h3>
<p>WorldBox ist das Ameisenterrarium unter den Götterspielen. Du setzt Menschen, Elfen, Orks und Zwerge auf eine Pixelkarte, siehst Reiche entstehen und wirfst eine Atombombe darauf, wenn dir langweilig wird. Mana, Kosten und Missionen gibt es nicht. ${WB} brachte es früh auf den Punkt: endlose Möglichkeiten, oft nur eine Handbreit tief. Die Steam-Gemeinde stört das kaum, 96 Prozent der englischen Rezensionen sind positiv. Bei Größe, Tempo und schierer Verrücktheit kommen wir da nicht mit. Der Haken: Der Early Access war einmal auf zwei Jahre angelegt und läuft seit ${steam('Dezember 2021', 1206560)}.</p>
<h3>The Universim</h3>
<p>The Universim führt ein knubbeliges Völkchen von der Steinzeit bis zu fremden Planeten. Du regierst mit Forschung und Bauplänen, dazu kommen Blitz und Wirbelsturm. Version 1.0 erschien im Januar 2024, bald darauf wurde es still, viele im Team waren laut Entwickler ausgebrannt. Im November 2026 kam überraschend ${notes('Update 1.1', 352720)}, das große Städte flüssiger macht. Die Kritiken auf ${OC} fallen freundlich aus, neXGam bemängelt aber, dass dem Spiel am Ende die Luft ausgeht. Richtig für dich, wenn du vor allem bauen willst und Wunder nur gelegentlich brauchst.</p>
<h3>Reus 2</h3>
<p>In Reus 2 lenkst du Riesen, die einen runden Planeten mit Wäldern, Pflanzen und Tieren belegen, damit Menschen dort gedeihen. ${GG} schwärmt von den Kombinationen, und auf Steam ist es mit 95 Prozent Zustimmung in den englischen Rezensionen das beliebteste fertige Spiel hier. Sei aber gewarnt: Unter dem hübschen Fell steckt ein Legespiel auf einem Raster. Wer Felsen werfen will, wird unglücklich. Wer gern tüftelt, bekommt das rundeste Spiel dieser Liste.</p>
<h2>Wenn dir das Böse fehlt</h2>
<h3>Sintopia</h3>
<p>Sintopia macht dich zum mittleren Angestellten der Hölle. Unten baust du Anlagen, in denen Sünder büßen, oben lebt ein Völkchen, das du mit Zaubern zum Vermehren ermunterst oder per Blitz zu dir nach unten holst. Das erinnert an Dungeon Keeper und an Verwaltungsrecht. ${JDR} lobt den Aufbauteil und den Humor, sagt aber auch, dass die Götterkräfte weniger Tiefe haben. Seit April 2026 ist es ${steam('komplett', 2213700)}, mit einer Geschichte von rund zehn Stunden. Eine moralische Wahl wie in Black &amp; White ist das kaum. Böse ist hier dein Beruf, nicht deine Entscheidung.</p>
<h2>Wenn du zurück zum Ursprung willst</h2>
<h3>Populous: The Beginning</h3>
<p>Bullfrogs Klassiker von 1998 kostet auf Steam rund fünf Euro und steht auch bei ${GOG}. Du spielst eine Schamanin, die mit ihrem Stamm 25 Planeten erobert und dabei Zauber wirft. Das ist mehr Echtzeitstrategie als Streichelzoo, und ein Alter von 28 Jahren sieht man jedem Bildpunkt an. Mancher Käufer bei GOG berichtet von Startproblemen unter heutigem Windows. Dafür ist es seit Jahrzehnten fertig, ein Zustand, den manche Konkurrenz noch vor sich hat.</p>
<h2>Was du dir sparen kannst</h2>
<p>Godus, Molyneux’ glückloser früherer Anlauf, wurde Ende 2023 ${GODUS('aus dem Steam-Shop genommen')}. From Dust gibt es ${steam('dort noch', 33460)}, seine formbaren Sand- und Lavamassen haben Freunde, doch nur 62 Prozent der englischen Rezensionen sind positiv. Und openblack, ein quelloffener Nachbau der Technik des ersten Black &amp; White, ${OPEN('braucht die Dateien des Originals')} und erschien 2024 in einer sehr frühen Fassung. Das ist ein Projekt für Bastler und hilft beim zweiten Teil nicht weiter.</p>
<h2>Alle neun auf einen Blick</h2>`,
  en: (c) => `
<p>Ask three people what they miss about Black &amp; White 2 and you will hear three different games described. The first talks about the hand he threw rocks with, the second about her cow. The third only wanted to build in peace, and then recalls the evening he set fire to the neighbours. That is why top ten lists help so little. They sort by rank when they ought to sort by longing.</p>
<p>So that is what we do here. One warning: one of the nine games is our own. It comes first because it is the one most plainly inspired by Black &amp; White 2, and it is labelled. We have not tested the others ourselves but compared them through reviews, store pages and developers’ notes, as of December 2026.</p>
<h2>If you miss the whole thing</h2>
<h3>{name} (our game)</h3>
<p>We are biased here, so let us stick to what can be counted. Of all nine, {name} is the one most plainly inspired by Black &amp; White 2. A hand that uproots trees and throws rocks. A creature that copies whatever you do until it has grown into a giant. Influence that grows only with your town. Prayers that turn into mana, miracles you draw in the air, and tribute that never stretches to everything. You win a foreign town with beauty or with catapults. Every other game in this list has some of these parts. We found none that has them all.</p>
<p>That does not make it a copy. The world, the peoples and the story are its own, and you face three gods with creatures of their own. It runs in the browser, free of charge, on a phone as well.</p>
${shot(c, 'sail-blossom', 'The Blossom Coast in {name}. Ioshi lives here. She has no wish to fight, only to be more beautiful than you.')}
<p>What speaks against it? There are no voices yet, only text. No magazine has reviewed it so far, so you will have to look for yourself. Saved games live in your browser and vanish when you clear its data. And in the single parts others are often better: Masters of Albion lets you walk your own streets, WorldBox has the bigger ideas, Reus 2 the cleverer puzzles. How close we come to the classic, and where it is ahead of us, is covered in the <a href="${c.to('compare')}">direct comparison</a>.</p>
<h2>If you miss the hand</h2>
<h3>Masters of Albion</h3>
<p>The most prominent candidate comes from Peter Molyneux himself. By day you build towns and have goods made, by night you fight off the undead, and above it all there floats a hand again. At launch in April 2026 ${VGC} gave it 4 out of 5 but was puzzled that this hand could not uproot a tree. ${PCG} found the early game too thin to recommend and changed its mind after the big October update: a higher frame rate, tenser nights, a hand that is allowed to touch more.</p>
<p>It still is not finished. ${steam('Early access', 3165650)} is meant to last about a year and covers the first chapter. In return you can step into your own people and walk their lanes. If you like the humour, a whiff of Fable and production chains, start here. If you want to raise an animal, read on.</p>
<h3>Fata Deum</h3>
<p>On paper this German game sounds like the answer to every prayer: grab your followers, outdo rival gods, mark land and people as good or evil. ${PCGDE} came away sobered in September 2025 all the same. Too repetitive, no campaign and, above all, no creature. The developers have been ${notes('busy ever since', 1330360)}. Miracles can now be drawn on the ground, and since August a proper divine hand has replaced the mouse pointer. We found neither a creature nor a campaign in the notes up to December. How it relates to our own game is covered in the <a href="${c.to('fatadeum')}">comparison with Fata Deum</a>.</p>
<p>On Steam, 60 per cent of the reviews are positive. It suits people who enjoy watching a game grow and forgive the gaps. Everybody else can wishlist it.</p>
<h2>If you miss the animal</h2>
<h3>The Wandering Village</h3>
<p>Here the animal is so large that your village stands on its back. Onbu plods through a poisoned world, and you can feed him, pet him and steer him with a gigantic horn, provided he trusts you. You can also discipline him and tap his bodily fluids. ${NL} describes both paths, awards 7 out of 10 and faults the thin story and the small choice of buildings.</p>
<p>Strictly speaking this is no god game. You are a village elder. But hardly anything else captures so well the feeling of having to negotiate with an enormous creature. And it has been ${steam('finished', 1121640)} since July 2025, which in this list already counts as a virtue.</p>
${pull('Lists sort by rank. They ought to sort by longing.')}
<h2>If you miss the people</h2>
<h3>WorldBox</h3>
<p>WorldBox is the ant farm among god games. You put humans, elves, orcs and dwarves on a pixel map, watch empires rise and drop a nuclear bomb on them when you get bored. Mana, costs and missions do not exist. ${WB} summed it up early on: endless possibilities, often only an inch deep. Steam’s crowd hardly minds, with 96 per cent of the English reviews positive. In scale, pace and sheer lunacy we cannot keep up. The catch is that early access was once planned for two years and has been running since ${steam('December 2021', 1206560)}.</p>
<h3>The Universim</h3>
<p>The Universim leads a dumpy little people from the Stone Age to other planets. You govern through research and building plans, with lightning and tornadoes on the side. Version 1.0 came out in January 2024, then things went quiet; much of the team, says its developer, was burned out. In November 2026 ${notes('update 1.1', 352720)} arrived out of the blue and made large cities run more smoothly. The reviews on ${OC} are friendly, though neXGam finds that it loses momentum towards the end. Right for you if you mainly want to build and need miracles only now and then.</p>
<h3>Reus 2</h3>
<p>In Reus 2 you direct giants who cover a round planet with forests, plants and animals so that humans can prosper there. ${GG} raves about the combinations, and with 95 per cent approval among English reviews on Steam it is the best-loved finished game here. Be warned, though: under the handsome fur sits a tile-laying puzzle on a grid. If you want to throw rocks, it will make you miserable. If you like to tinker, it is the most rounded game on this list.</p>
<h2>If you miss being evil</h2>
<h3>Sintopia</h3>
<p>Sintopia makes you a middle manager of Hell. Downstairs you build facilities in which sinners atone, upstairs lives a little people whom you coax into multiplying with spells, or fetch downstairs with a bolt of lightning. Think Dungeon Keeper with administrative law. ${JDR} praises the management side and the humour but also says that the godly powers have less depth. It has been ${steam('complete', 2213700)} since April 2026, with a story of roughly ten hours. Evil is your job here, not your decision.</p>
<h2>If you want to go back to the source</h2>
<h3>Populous: The Beginning</h3>
<p>Bullfrog’s classic of 1998 costs about five euros on Steam and is sold on ${GOG} as well. You play a shaman who conquers 25 planets with her tribe, hurling spells as she goes. It is more real-time strategy than petting zoo, and it looks its 28 years. Some buyers on GOG report trouble starting it on present-day Windows. But it has been finished for decades, a condition some of its rivals have yet to reach.</p>
<h2>What you can skip</h2>
<p>Godus, Molyneux’s luckless earlier attempt, was ${GODUS('withdrawn from the Steam store')} at the end of 2023. From Dust is ${steam('still there', 33460)}, and its mouldable sand and lava have their friends, but only 62 per cent of the English reviews are positive. And openblack, an open source rebuild of the technology behind the first Black &amp; White, ${OPEN('needs the files of the original')} and appeared in a very early version in 2024. It is one for tinkerers and no help with the second game.</p>
<h2>All nine at a glance</h2>`,
};

// Game; what it gives back; state; computers (as listed on Steam); regular price; share of positive reviews on Steam
const ROWS = {
  de: [
    ['{name} (unser Spiel)', 'Hand, Kreatur, Volk, Gut und Böse, Tribut', 'Neu, ohne Stimmen', 'Browser', 'Kostenlos', 'Noch keine'],
    ['Masters of Albion', 'Hand, Aufbau, Gesinnung', 'Early Access seit April 2026', 'Windows', '25 €', '65 %'],
    ['Fata Deum', 'Hand, Rivalen, Gut und Böse', 'Early Access seit September 2025', 'Windows', '30 €', '60 %'],
    ['The Wandering Village', 'Riesentier', 'Fertig, Juli 2025', 'Windows, Mac, Linux', '30 €', '92 % *'],
    ['WorldBox', 'Völker, Katastrophen', 'Early Access seit Dezember 2021', 'Windows, Mac, Linux', '20 €', '96 % *'],
    ['The Universim', 'Volk, Aufbau', 'Fertig, Januar 2024', 'Windows, Mac, Linux', '28 €', '79 % *'],
    ['Reus 2', 'Riesen, Tüfteln', 'Fertig, Mai 2024', 'Windows', '25 €', '95 % *'],
    ['Sintopia', 'Bosheit, Verwaltung', 'Fertig, April 2026', 'Windows', '35 €', '79 %'],
    ['Populous: The Beginning', 'Ursprung, Strategie', 'Fertig, 1998', 'Windows', '5 €', '87 %'],
  ],
  en: [
    ['{name} (our game)', 'Hand, creature, people, good and evil, tribute', 'New, no voices', 'Browser', 'Free', 'None yet'],
    ['Masters of Albion', 'Hand, building, alignment', 'Early access since April 2026', 'Windows', '€25', '65%'],
    ['Fata Deum', 'Hand, rivals, good and evil', 'Early access since September 2025', 'Windows', '€30', '60%'],
    ['The Wandering Village', 'Giant animal', 'Finished, July 2025', 'Windows, Mac, Linux', '€30', '92% *'],
    ['WorldBox', 'Peoples, disasters', 'Early access since December 2021', 'Windows, Mac, Linux', '€20', '96% *'],
    ['The Universim', 'People, building', 'Finished, January 2024', 'Windows, Mac, Linux', '€28', '79% *'],
    ['Reus 2', 'Giants, puzzling', 'Finished, May 2024', 'Windows', '€25', '95% *'],
    ['Sintopia', 'Wickedness, management', 'Finished, April 2026', 'Windows', '€35', '79%'],
    ['Populous: The Beginning', 'Origins, strategy', 'Finished, 1998', 'Windows', '€5', '87%'],
  ],
};

export default {
  text: {
    en: {
      title: 'Games like Black & White 2: what to play today', description: 'Nine games like Black & White 2, sorted by what you miss: the hand, the creature, the people or being evil. With state, price, weaknesses and an honest verdict.',
      h: 'Games like Black & White 2', kicker: 'Guide: god games in December 2026', p: 'No game replaces it completely. The closest is {name}, our own game. For the hand alone, play Masters of Albion; for the giant animal, The Wandering Village; for the people, WorldBox. A guide to nine god games and their relatives, faults included.',
      teaser: 'The hand, the creature, the people or a clear conscience about being evil: which of nine games gives you back what you miss, and what is wrong with each of them.',
      'th.game': 'Game', 'th.gives': 'Gives you back', 'th.state': 'State', 'th.runs': 'Computer', 'th.price': 'Price', 'th.steam': 'Positive on Steam',
      'table.note': 'As of 26 December 2026. Regular price on Steam in Germany, rounded, without sales; shares and systems from the Steam pages. * English-language reviews only.',
      'who.h': 'Verdict', 'who.now.h': 'Buy now if …', 'who.now': '… you want something finished. The Wandering Village for the animal, Reus 2 for the brain, Sintopia for the wickedness. WorldBox may be called early access, but it already offers more than most people will ever see.', 'who.wait.h': 'Wait if …', 'who.wait': '… you are after the hand. Masters of Albion has turned the corner according to PC Gamer, Fata Deum is still on its way there. Both change from month to month. If you want it all in one, try {name} in the meantime. It costs you nothing except an evening.',
      'src.h': 'Sources and small print', 'src.p': 'Opinions come from the linked reviews. Prices, dates and shares are from the Steam pages of {list}; the 1998 date of Populous: The Beginning is from GOG.', 'src.note': 'We make {name} ourselves and earn nothing from the links. All other names belong to their owners. We are neither connected with them nor supported by them, and {name} is a game of its own.',
    },
    de: {
      title: 'Spiele wie Black & White 2: Was sich heute lohnt', description: 'Neun Spiele wie Black & White 2, sortiert nach dem, was dir fehlt: Hand, Kreatur, Volk oder das Böse. Mit Stand, Preis, Schwächen und ehrlichem Urteil.',
      h: 'Spiele wie Black & White 2', kicker: 'Wegweiser: Götterspiele im Dezember 2026', p: 'Ganz ersetzt es keines. Am nächsten kommt ihm {name}, unser eigenes Spiel. Nur für die Hand spielst du Masters of Albion, für das Riesentier The Wandering Village, für das Volk WorldBox. Ein Wegweiser durch neun Götterspiele und ihre Verwandten, samt Macken.',
      teaser: 'Die Hand, die Kreatur, das Volk oder ein gutes Gewissen beim Bösesein: welches von neun Spielen dir zurückgibt, was du vermisst, und wo es jeweils hakt.',
      'th.game': 'Spiel', 'th.gives': 'Gibt dir zurück', 'th.state': 'Stand', 'th.runs': 'Rechner', 'th.price': 'Preis', 'th.steam': 'Positiv auf Steam',
      'table.note': 'Stand 26. Dezember 2026. Regulärer Preis auf Steam in Deutschland, gerundet, ohne Rabatte; Anteile und Systeme von den Steam-Seiten. * Nur englischsprachige Rezensionen.',
      'who.h': 'Fazit', 'who.now.h': 'Greif jetzt zu, wenn …', 'who.now': '… du etwas Fertiges willst. The Wandering Village fürs Tier, Reus 2 für den Kopf, Sintopia für die Bosheit. WorldBox nennt sich zwar Early Access, bietet aber schon mehr, als die meisten je sehen werden.', 'who.wait.h': 'Warte ab, wenn …', 'who.wait': '… es dir um die Hand geht. Masters of Albion hat laut PC Gamer die Kurve bekommen, Fata Deum ist noch unterwegs dorthin. Beide ändern sich von Monat zu Monat. Willst du alles in einem, probier in der Zwischenzeit {name}. Es kostet dich nichts außer einem Abend.',
      'src.h': 'Quellen und Kleingedrucktes', 'src.p': 'Die Urteile stammen aus den verlinkten Kritiken. Preise, Daten und Anteile stehen auf den Steam-Seiten von {list}; das Jahr 1998 für Populous: The Beginning nennt GOG.', 'src.note': 'Wir machen {name} selbst und verdienen an den Links nichts. Alle anderen Namen gehören ihren Inhabern. Wir sind mit ihnen weder verbunden noch werden wir von ihnen unterstützt, und {name} ist ein eigenständiges Spiel.',
    },
  },
  body(c) {
    const { t } = c, list = [['Masters of Albion', 3165650], ['Fata Deum', 1330360], ['The Wandering Village', 1121640], ['WorldBox', 1206560], ['The Universim', 352720], ['Reus 2', 1875060], ['Sintopia', 2213700], ['Populous: The Beginning', 2616430], ['From Dust', 33460]].map(([name, id]) => steam(name, id)).join(', ');
    return article(c, `${STORY[c.lang](c).replaceAll('{name}', esc(c.name))}
${table(['game', 'gives', 'state', 'runs', 'price', 'steam'].map((k) => t(`th.${k}`)), ROWS[c.lang].map((r) => r.map((x) => x.replace('{name}', c.name))))}
<p class="small">${t('table.note')}</p>
<h2>${t('who.h')}</h2>${box([[t('who.now.h'), t('who.now')], [t('who.wait.h'), t('who.wait')]])}
<p class="last"><a class="play" href="${c.to('play')}">${t('play')}</a></p>
<div class="small"><h2>${t('src.h')}</h2><p>${t('src.p', { list })}</p><p>${t('src.note')}</p></div>`, pic(c.root, 'top-alternatives', { alt: '', sizes: '100vw', eager: true }));
  },
};
