// Where to get Black & White 2 today. Rules: no site that offers the old game for download is named or linked; what is known, what is reported and what is guessed stay apart; every fact has its source.
// Checked on 26 December 2026. What changes: votes at GOG, prices, the search in both shops, news about a remaster.
import { esc, pic } from '../html.js';
import { article, box, pull, table } from './article.js';

const out = (name, url) => `<a class="out" rel="noopener" href="${url}">${name}</a>`;
const WISH = 'https://www.gog.com/dreamlist/game/black-white-2', LIMBO = 'https://www.pcgamer.com/lost-in-limbo-on-the-hunt-for-pc-gamings-abandoned-classics/', PETER = 'https://www.pcgamer.com/games/strategy/peter-molyneux-explains-why-black-and-white-3-remains-mia-and-then-drops-a-tantalising-teaser-its-such-a-difficult-difficult-challenging-title-to-develop/';
const DISCS = 'https://www.pcgamer.com/its-2019-and-theres-still-no-way-to-play-black-and-white-without-the-original-discs/', END = 'https://www.pcgamer.com/lionhead-is-officially-no-more/', SHACK = 'https://www.shacknews.com/article/41569/microsoft-acquires-lionhead-studios', MS = 'https://news.microsoft.com/source/2006/04/06/microsoft-game-studios-acquires-video-game-luminary-peter-molyneuxs-lionhead-studios/';
const NOCLIP = 'https://www.gamingbible.com/news/gamers-begging-for-black-white-remaster-20221201', GOG = 'https://darylbaxter.com/posts/gog-preservation-program-interview/', GAMES = 'https://www.pcgames.de/Black-und-White-Spiel-19043/News/Remaster-Remastered-Peter-Molyneux-1557203/';
const WIKI = 'https://en.wikipedia.org/wiki/Black_%26_White_2', GODS = 'https://en.wikipedia.org/wiki/Black_%26_White_2:_Battle_of_the_Gods', GONE = 'https://delistedgames.com/black-white-2/', HEXUS = 'https://hexus.net/gaming/news/pc/1610-black-white-2/?page=2', SAFE = 'https://www.pcgamer.com/security-update-disables-safedisc-games-in-windows-vista-7-and-8/';
const COST = 'https://www.pricecharting.com/game/pc-games/black-&amp;-white-2', COST2 = 'https://www.pricecharting.com/game/pc-games/black-&amp;-white-2-battle-of-the-gods';
const P64 = 'https://www.gesetze-im-internet.de/urhg/__64.html', P69A = 'https://dejure.org/gesetze/UrhG/69a.html', P69C = 'https://dejure.org/gesetze/UrhG/69c.html', PCW = 'https://www.pcwelt.de/article/1095697/rechtliche-grauzone-abandonware-archive-fuer-vergessene-spiele.html';

const STORY = {
  de: (c) => `
<p>Auf der Wunschliste von GOG steht ein Spiel, das niemand dort kaufen kann, und 117.628 Stimmen stehen daneben. So viele zählte ${out('der Eintrag zu Black &amp; White 2', WISH)} am 26. Dezember 2026, dazu 253 Erinnerungen von Spielern. Einer erzählt vom Vater eines Freundes, der die Sammlerausgabe nach Hause brachte, und damit war das Wochenende verplant. Man liest das und möchte sofort bezahlen. Nur ist da keine Kasse.</p>
<p>Das ist kein Versehen eines einzelnen Ladens. Bei Steam und GOG brachte unsere Suche am selben Tag keinen Treffer für das Spiel. An der Nachfrage liegt es offenbar nicht. Es liegt, soweit man das von außen sehen kann, an den Rechten.</p>
<h2>Ein Studio verschwindet, die Spiele bleiben liegen</h2>
<p>Black &amp; White 2 kam ${out('im Oktober 2005', WIKI)} in die Läden, entwickelt von Lionhead, verlegt von Electronic Arts. Ein halbes Jahr später, am 6. April 2006, ${out('kaufte Microsoft das Studio', MS)}. Drei Wochen danach erschien die Erweiterung <i>Battle of the Gods</i>, und zwar ${out('immer noch bei EA', GODS)}. Der Entwickler gehörte also schon dem einen Konzern, das Spiel verkaufte weiterhin der andere. Darin steckt vermutlich der ganze Ärger von heute.</p>
<p>Am 29. April 2016 ${out('schloss Microsoft Lionhead endgültig', END)}. Seither fehlt das Studio, das in der Mitte sitzen und beide Seiten an einen Tisch bitten könnte.</p>
<p>Ganz ohne Download war das Spiel übrigens nicht immer. Die Mac-Fassung von Feral Interactive stand ${out('ab November 2014 im App Store von Apple', WIKI)}. Das Archiv ${out('Delisted Games', GONE)} vermutet ihr Ende im Juni 2016, weil sie danach in gespeicherten Seiten nicht mehr als käuflich auftaucht. Unmöglich war ein digitaler Verkauf also nie.</p>
<h2>Wem gehört Black &amp; White 2?</h2>
<p>Hier wird es seltsam, denn die Quellen widersprechen einander, und zwar gründlich. Zum Kauf 2006 meldete ${out('Shacknews', SHACK)}, Microsoft habe auch die Rechte an Black &amp; White erworben, bestehende Verträge mit anderen Verlagen würden eingehalten. In der Pressemitteilung von Microsoft selbst wird die Reihe zwar erwähnt, von Rechten an ihr steht dort nichts.</p>
<p>Neun Jahre später fragte ${out('PC Gamer', LIMBO)} nach. Die Auskunft eines Microsoft-Sprechers laut dem Bericht vom März 2015: Die Marke sei beim Kauf nicht mitgekommen, sie liege noch bei EA. EA antwortete dem Magazin nicht. 2019 schrieb ${out('dieselbe Redaktion', DISCS)} wieder das Gegenteil, nämlich dass Lionheads Marken an Microsoft gegangen seien, eine Neuauflage aber eine Einigung mit EA brauche. ${out('Gaming Bible', NOCLIP)} gab 2022 eine Dokumentation von Noclip so wieder: Marke und Programmcode bei Microsoft, Vertrieb bei EA.</p>
<p>Und Peter Molyneux, der es wissen könnte? Der Lionhead-Gründer sagte ${out('im Oktober 2026 zu PC Gamer', PETER)}, die Rechte an einem dritten Teil lägen bei EA, die an einem vierten bei Microsoft. Das klingt wie ein Witz über Anwälte, ist aber die genaueste Aussage eines Beteiligten, die wir gefunden haben. Über den zweiten Teil sagt sie nichts.</p>
<p>Sicher ist damit nur, dass zwei Konzerne im Spiel sind. Eine gemeinsame Erklärung von beiden haben wir nicht gefunden. Dass ein Verkauf zwei Unterschriften bräuchte, liegt nahe, bleibt aber ein Schluss aus Berichten. Wer dir im Forum ganz genau sagt, wem das Spiel gehört, hat entweder den Vertrag gelesen oder ihn sich ausgedacht.</p>
${pull('Zwei Konzerne, ein Vertrag, keine Kasse.')}
<h2>Was die Stimmen bei GOG bringen</h2>
<p>Die Abstimmung nennt sich Dreamlist, und sie ist genau das: ein Wunsch mit Zähler. Der erste Teil lag dort am selben Tag mit 140.398 Stimmen noch weiter vorn. GOG kann damit zu einem Rechteinhaber gehen und auf eine Zahl zeigen. Verpflichtet ist dadurch niemand.</p>
<p>Zuzanna Rybacka, Sprecherin von GOG, nannte Black &amp; White ${out('im Oktober 2026 in einem Interview', GOG)} ganz oben auf der Wunschliste und sprach bei Spielen dieser Art von sehr verwickelten rechtlichen Verhältnissen. Abstimmen kostet nichts. Warten würden wir darauf nicht.</p>
<p>Bleibt das Gerücht des Jahres. Molyneux meinte im selben Gespräch mit PC Gamer: „I think there are people working on a Black &amp; White remaster.“ Mehr wollte er nicht sagen. ${out('PC Games', GAMES)} weist zu Recht darauf hin, dass sein heutiges Studio keine Rechte an der Marke hat, dass eine Bestätigung fehlt und offen ist, um welchen Teil es ginge. Bis Ende Dezember 2026 haben wir keine Ankündigung gefunden.</p>
<h2>Der ehrliche Weg führt über den Flohmarkt</h2>
<p>Also gebraucht. Zum Glück ist Black &amp; White 2 alt, aber nicht selten. ${out('PriceCharting', COST)} wertet Verkäufe aus, vor allem bei eBay und in Dollar, und kommt für eine vollständige Ausgabe auf rund 18 Dollar. Die ${out('Erweiterung', COST2)} kostet etwa dasselbe. Einen ähnlich gut belegten Wert für Deutschland haben wir nicht gefunden. Schau dort auf verkaufte Artikel, denn verlangen kann jeder alles.</p>`,
  en: (c) => `
<p>There is a game on GOG’s wish list that nobody can buy there, and next to it stand 117,628 votes. That was the count on ${out('the entry for Black &amp; White 2', WISH)} on 26 December 2026, along with 253 memories left by players. One recalls a friend’s dad coming home with the collector’s edition, and that was the weekend gone. You want to pay on the spot. There just isn’t a till.</p>
<p>This is no oversight by a single shop. On the same day our searches on Steam and GOG turned up no copy of the game. Demand does not seem to be the problem. As far as anyone can tell from outside, the rights are.</p>
<h2>A studio vanishes, its games stay behind</h2>
<p>Black &amp; White 2 reached the shops ${out('in October 2005', WIKI)}, developed by Lionhead and published by Electronic Arts. Half a year later, on 6 April 2006, ${out('Microsoft bought the studio', MS)}. Three weeks after that the expansion <i>Battle of the Gods</i> came out, ${out('still under the EA label', GODS)}. So the developer already belonged to one corporation while the other went on selling the game. That is probably where all of today’s trouble began.</p>
<p>On 29 April 2016 ${out('Microsoft closed Lionhead for good', END)}. Since then nobody in the middle could invite both sides to the table.</p>
<p>The game was not always without a download, by the way. Feral Interactive’s Mac version was sold ${out('on Apple’s App Store from November 2014', WIKI)}. The archive ${out('Delisted Games', GONE)} puts its likely end in June 2016, the last time saved pages show it on sale. So selling the game digitally was never impossible.</p>
<h2>Who owns Black &amp; White 2?</h2>
<p>This is where it gets strange, because the sources contradict each other, and thoroughly so. When the studio was sold in 2006, ${out('Shacknews', SHACK)} reported that Microsoft had acquired the rights to Black &amp; White as well and that existing contracts with other publishers would be honoured. Microsoft’s own press release mentions the series but says nothing about rights to it.</p>
<p>Nine years later ${out('PC Gamer', LIMBO)} asked. According to its report of March 2015, a Microsoft representative said the brand had not come over with the purchase and still lay with EA. EA did not reply to the magazine. In 2019 ${out('the same publication', DISCS)} wrote the opposite: Lionhead’s properties had gone to Microsoft, though a new version would need a deal with EA. In 2022 ${out('Gaming Bible', NOCLIP)} summed up a Noclip documentary like this: brand and code with Microsoft, distribution with EA.</p>
<p>And Peter Molyneux, who might know? In ${out('October 2026 Lionhead’s founder told PC Gamer', PETER)} that the rights to a third game are EA’s and those to a fourth are Microsoft’s. It sounds like a joke about lawyers and says nothing about the second game, yet we found no more precise statement by anyone involved.</p>
<p>All that is certain, then, is that two corporations have a hand in this. We found no joint statement from them. That a sale would take two signatures is a fair guess, no more. Anyone on a forum who knows exactly who owns the game has either read the contract or made it up.</p>
${pull('Two corporations, one contract, no till.')}
<h2>What the votes at GOG are good for</h2>
<p>The poll is called Dreamlist, a wish with a counter. The first game was even further ahead that day, with 140,398 votes. GOG can show such a number to a rights holder. Nobody is bound by it.</p>
<p>${out('In an interview in October 2026', GOG)} GOG’s spokeswoman Zuzanna Rybacka placed Black &amp; White at the top of the list and described the legal position of games like it as very tangled. Voting costs nothing. We would not wait up for it.</p>
<p>That leaves the rumour of the year. In the same PC Gamer conversation Molyneux said: “I think there are people working on a Black &amp; White remaster.” He would not go further. ${out('PC Games', GAMES)} rightly points out that his present studio holds no rights to the brand, that nothing is confirmed, and that it is open which game it would be. By late December 2026 we had found no announcement.</p>
<h2>The honest road leads through the flea market</h2>
<p>Second-hand it is, then. Luckily Black &amp; White 2 is old but not rare. ${out('PriceCharting', COST)}, which tracks completed sales, mostly on eBay and in dollars, arrives at about 18 dollars for a complete copy. The ${out('expansion', COST2)} costs much the same. We found no equally solid figure for Europe. Look at items that have actually sold, because anybody can ask for anything.</p>`,
};

const CHECK = {
  de: (c) => `
<p>Welche Ausgabe? Die normale reicht. Die Sammlerausgabe brachte laut ${out('Hexus', HEXUS)} eine DVD über die Entstehung und den Tiger als fünfte Kreatur mit, und den Tiger ${out('bekommst du auch über die Erweiterung', GODS)}. Die wiederum lohnt sich, weil sie dir einen göttlichen Gegner gibt. Sie ist aber ein Zusatz: Du brauchst das Hauptspiel dazu, und in manchem Angebot steckt eben nur sie.</p>
<h2>Fünf Fragen an den Verkäufer</h2>
<ol>
<li><b>Ist der Schlüssel dabei?</b> Lass dir bestätigen, dass der Code für die Installation vorhanden und lesbar ist, für Hauptspiel und Erweiterung. Das Foto davon gehört nicht in die öffentliche Anzeige. „Nur Discs“ ist oft deshalb billig, weil etwas fehlt.</li>
<li><b>Sind alle Datenträger da?</b> Das Hauptspiel wird meist als Satz aus vier Discs angeboten, mit Erweiterung sind es oft fünf. Es tauchen auch Fassungen auf DVD auf. Frag nach der Zahl auf der Hülle.</li>
<li><b>Wie sehen die Unterseiten aus?</b> Feine Spuren sind normal, tiefe Kratzer und Risse am Innenring nicht. „Ungetestet“ heißt übersetzt: Dein Risiko.</li>
<li><b>Liegt das Handbuch bei?</b> Es ist hübsch und zum Nachschlagen noch immer nützlich.</li>
<li><b>Welche Sprache, welches System?</b> Frag nach deutscher Fassung, wenn sie dir wichtig ist. Einen Ländercode wie bei Film-DVDs haben wir nirgends erwähnt gefunden. Verwechsle nur nicht die Mac-Ausgabe mit der für Windows.</li>
</ol>
<p>Und dann ist da die Hürde, die auf keiner Schachtel steht. Als Kopierschutz steckt laut ${out('den offiziellen Hinweisen zu Patch 1.2', 'https://worthplaying.com/article/2006/2/7/news/30850-black-white-2-v12-patch-available-now')} SafeDisc auf der Disc, und den ${out('unterstützt Windows ab Version 10 nicht mehr', SAFE)}. Eine einwandfreie Disc kann sich also einlesen lassen und trotzdem nicht starten. Mehr dazu steht in unserem Artikel über <a href="${c.to('windows')}">Black &amp; White 2 unter Windows 11</a>.</p>
<h2>Und was ist mit Abandonware?</h2>
<p>Wer nach dem Spiel sucht, landet schnell bei diesem Wort. Es bedeutet „aufgegebene Software“ und meint Programme, die keiner mehr verkauft. Das klingt nach einer Regel, ist aber keine. Das deutsche Urheberrecht kennt für ${out('Computerprogramme', P69A)} keinen Zustand namens „vergessen“. Der Schutz endet ${out('siebzig Jahre nach dem Tod des Urhebers', P64)}. Peter Molyneux gab im Herbst 2026 noch Interviews. Wäre er allein maßgeblich, liefe die Frist mindestens bis 2096, und wir gönnen ihm sehr viel mehr.</p>
<p>Kopieren und ins Netz stellen darf ein Programm ${out('nur, wer die Zustimmung des Rechteinhabers hat', P69C)}. Dass gerade keiner verkauft, ersetzt diese Zustimmung nicht. Manche Inhaber geben alte Spiele ausdrücklich frei. Ohne Freigabe, schrieb die GameStar schon 2008 ${out('bei PC-Welt', PCW)}, sei das kein Kavaliersdelikt. Eine Freigabe für Black &amp; White 2 haben wir nicht gefunden.</p>
<p>Die gute Nachricht steht im selben Paragrafen: Eine Disc, die mit Zustimmung in Europa verkauft wurde, darf weiterverkauft werden. Der Flohmarkt ist also sauber. Das ist unser Verständnis der Texte und keine Rechtsberatung.</p>
<h2>Fazit: Was man weiß und was man rät</h2>`,
  en: (c) => `
<p>Which edition? The ordinary one will do. According to ${out('Hexus', HEXUS)}, the collector’s edition added a making-of DVD and the tiger as a fifth creature, and the tiger ${out('also comes with the expansion', GODS)}. The expansion is worth having for its divine opponent. But it is an add-on, and some offers leave out the main game you need for it.</p>
<h2>Five questions for the seller</h2>
<ol>
<li><b>Is the key included?</b> Have the seller confirm that the installation code is there and legible, for the main game and for the expansion. A photo of it does not belong in the public listing. “Discs only” is often cheap because something is missing.</li>
<li><b>Are all the discs there?</b> The main game is mostly offered as a set of four, and often five with the expansion. DVD versions turn up as well. Ask for the number printed on the case.</li>
<li><b>What do the undersides look like?</b> Fine marks are normal, deep scratches and cracks around the hub are not. “Untested” translates as: your risk.</li>
<li><b>Is the manual included?</b> It is handsome and still useful for looking things up.</li>
<li><b>Which language, which system?</b> Ask, if you care about playing in English, because European copies vary. We found no mention of a region code like the one on film DVDs. Just do not mistake the Mac edition for the Windows one.</li>
</ol>
<p>Then there is the hurdle printed on no box. According to ${out('the official notes on patch 1.2', 'https://worthplaying.com/article/2006/2/7/news/30850-black-white-2-v12-patch-available-now')} the disc is protected by SafeDisc, and ${out('Windows has not supported that since version 10', SAFE)}. A flawless disc may therefore be read without complaint and still not start. There is more in our article on <a href="${c.to('windows')}">Black &amp; White 2 on Windows 11</a>.</p>
<h2>What about abandonware?</h2>
<p>Search for the game and you soon run into this word. It means software that nobody sells any more, and it is not a legal term. We checked for Germany: copyright law there knows no state called “forgotten” for ${out('computer programs', P69A)}. Protection ends ${out('seventy years after the author’s death', P64)}. Peter Molyneux was still giving interviews in the autumn of 2026. If he alone mattered, the term would run until 2096 at the very least, and we wish him a great deal longer.</p>
<p>Copying a program and putting it online ${out('takes the consent of the rights holder', P69C)}. That nobody is selling it at the moment does not replace that consent. Some owners do release old games explicitly. Without a release it is no trifling matter, as the German magazine GameStar wrote back in 2008 ${out('on PC-Welt', PCW)}. We found no release for Black &amp; White 2.</p>
<p>The good news is in the same section of the law: a disc sold in Europe with consent may be sold on. So the flea market is above board. This is our reading of the texts, not legal advice, and other countries have rules of their own.</p>
<h2>Verdict: what is known and what is guessed</h2>`,
};

export default {
  text: {
    en: {
      title: 'Black & White 2: where can you still buy it today?', description: 'Black & White 2 is on neither Steam nor GOG. Who may hold the rights, what a used copy costs, what to ask the seller and what abandonware means in law.',
      h: 'Where can you get Black & White 2 today?', kicker: 'Buying guide: Black & White 2', p: 'The short answer: used, on disc, and nowhere else that we could find. We found no official download for Windows in December 2026. The long answer involves two corporations, a closed studio and more than a hundred thousand votes.',
      teaser: 'Not on Steam, not on GOG, but more than a hundred thousand votes on the wish list. Why nobody sells Black & White 2, and how to buy a used copy without regrets.',
      'th.game': 'Black & White 2', 'th.more': 'Battle of the Gods', 'row.loose': 'Discs only', 'row.full': 'Complete, with box and manual', 'row.new': 'Still sealed',
      'cost.loose': 'about $8', 'cost.full': 'about $18', 'cost.new': 'about $27', 'more.loose': 'about $8', 'more.full': 'about $18', 'more.new': 'about $37', 'cost.note': 'Market values from PriceCharting, December 2026, without postage. Based on few sales, so treat them as a rough guide.',
      'sure.h': 'Known', 'sure': 'Steam and GOG do not list the game. EA published it, Microsoft bought Lionhead in 2006 and closed it in 2016.',
      'said.h': 'Reported, but contradictory', 'said': 'Who holds the brand. A Microsoft representative said EA in 2015; other reports say Microsoft, with the right to sell remaining at EA.',
      'guess.h': 'Guessed', 'guess': 'That a new edition fails only because of two signatures. And that somebody is already working on a remaster: Molyneux believes so, nobody has confirmed it.',
      'ours.h': 'And if you want to start tonight', 'ours': 'If you want this very game, get the disc. If you mainly miss the hand, the village and an animal with a mind of its own, take a look at {name}, a god game of our own. It runs in the browser, costs nothing and tells its own story in eight lands. It has no voices yet, and no magazine has reviewed it so far. How the two differ is in <a href="{link}">our comparison</a>.',
      'src.h': 'Small print', 'src.p': 'All sources are linked in the text. Votes, prices and shop searches: 26 December 2026. We did not install the old game for this article.', 'src.note': 'We make {name} ourselves. Black & White 2 is a name belonging to its owners; we are neither connected with them nor supported by them.',
    },
    de: {
      title: 'Black & White 2 kaufen: Wo gibt es das Spiel heute noch?', description: 'Black & White 2 gibt es weder bei Steam noch bei GOG. Wer die Rechte haben könnte, was eine gebrauchte Ausgabe kostet, worauf du achtest und was Abandonware rechtlich heißt.',
      h: 'Wo bekommt man Black & White 2 heute noch?', kicker: 'Kaufberatung: Black & White 2', p: 'Die kurze Antwort: gebraucht, auf Disc, und sonst nirgends, soweit wir sehen. Einen offiziellen Download für Windows haben wir im Dezember 2026 nicht gefunden. Die lange Antwort handelt von zwei Konzernen, einem geschlossenen Studio und über hunderttausend Stimmen.',
      teaser: 'Nicht bei Steam, nicht bei GOG, aber über hunderttausend Stimmen auf der Wunschliste. Warum niemand Black & White 2 verkauft und wie der Gebrauchtkauf gelingt.',
      'th.game': 'Black & White 2', 'th.more': 'Battle of the Gods', 'row.loose': 'Nur die Discs', 'row.full': 'Vollständig, mit Hülle und Handbuch', 'row.new': 'Noch versiegelt',
      'cost.loose': 'etwa 8 Dollar', 'cost.full': 'etwa 18 Dollar', 'cost.new': 'etwa 27 Dollar', 'more.loose': 'etwa 8 Dollar', 'more.full': 'etwa 18 Dollar', 'more.new': 'etwa 37 Dollar', 'cost.note': 'Marktwerte von PriceCharting, Dezember 2026, ohne Versand. Sie beruhen auf wenigen Verkäufen, nimm sie als grobe Richtung.',
      'sure.h': 'Bekannt', 'sure': 'Steam und GOG führen das Spiel nicht. EA hat es verlegt, Microsoft hat Lionhead 2006 gekauft und 2016 geschlossen.',
      'said.h': 'Berichtet, aber widersprüchlich', 'said': 'Wem die Marke gehört. Ein Sprecher von Microsoft nannte 2015 EA, andere Berichte nennen Microsoft und sehen bei EA nur den Vertrieb.',
      'guess.h': 'Vermutet', 'guess': 'Dass eine Neuauflage nur an zwei Unterschriften scheitert. Und dass schon jemand an einem Remaster sitzt: Molyneux glaubt es, bestätigt hat es niemand.',
      'ours.h': 'Und wenn du heute Abend anfangen willst', 'ours': 'Willst du genau dieses Spiel, hol dir die Disc. Fehlen dir vor allem die Hand, das Dorf und ein Tier mit eigenem Kopf, dann schau dir {name} an, unser eigenes Götterspiel. Es läuft im Browser, kostet nichts und erzählt in acht Ländern eine eigene Geschichte. Stimmen hat es noch keine, und getestet hat es bisher auch kein Magazin. Was die beiden unterscheidet, steht in <a href="{link}">unserem Vergleich</a>.',
      'src.h': 'Kleingedrucktes', 'src.p': 'Alle Quellen sind im Text verlinkt. Stimmen, Preise und Suche in den Läden: Stand 26. Dezember 2026. Das alte Spiel haben wir für diesen Artikel nicht installiert.', 'src.note': 'Wir machen {name} selbst. Black & White 2 ist ein Name, der seinen Inhabern gehört; wir sind mit ihnen weder verbunden noch werden wir von ihnen unterstützt.',
    },
  },
  body(c) {
    const { t } = c, rows = ['loose', 'full', 'new'].map((k) => [t(`row.${k}`), t(`cost.${k}`), t(`more.${k}`)]), fill = (html) => html.replaceAll('{name}', esc(c.name));
    return article(c, `${fill(STORY[c.lang](c))}
${table(['', t('th.game'), t('th.more')], rows)}
<p>${t('cost.note')}</p>
${fill(CHECK[c.lang](c))}
${box(['sure', 'said', 'guess'].map((k) => [t(`${k}.h`), t(k)]))}
<h2>${t('ours.h')}</h2><p>${t('ours', { link: c.to('compare') })}</p>
<p class="last"><a class="play" href="${c.to('play')}">${t('play')}</a></p>
<div class="small"><h2>${t('src.h')}</h2><p>${t('src.p')}</p><p>${t('src.note')}</p></div>`, pic(c.root, 'top-buy', { alt: '', sizes: '100vw', eager: true }));
  },
};
