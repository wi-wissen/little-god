// Comparison with Fata Deum. Facts about it are read on the linked pages, state 27 December 2026: look again before changing the date in the text. We have not played it, so opinions belong to those who are named.
// Do not call it the official successor of Black & White 2: no source says so.
import { esc, pic } from '../html.js';
import { article, shot, box, pull, table } from './article.js';

const out = (name, url) => `<a class="out" rel="noopener" href="${url}">${name}</a>`;
const STEAM = (w) => out(w, 'https://store.steampowered.com/app/1330360/'), NEWS = (w) => out(w, 'https://steamcommunity.com/app/1330360/allnews/'), TALK = (w) => out(w, 'https://steamcommunity.com/app/1330360/discussions/0/592893000025126395/'), GOG = out('GOG', 'https://www.gog.com/en/game/fata_deum_the_god_sim');
const PCG = out('PC Games', 'https://www.pcgames.de/Fata-Deum-Spiel-75397/Specials/Deutsche-Goetter-Sim-will-Black-und-White-beerben-unser-Early-Access-Fazit-1482507/2/'), GL = out('GameLuster', 'https://gameluster.com/fata-deum-early-access-review-race-to-godhood/');

const STORY = {
  de: (c) => `
<p>Im August 2026 bekam ein Spiel aus Deutschland seine Hand. Bis dahin hatte in Fata Deum ein glühender kleiner Imp den Mauszeiger gespielt, dann schrieben die Entwickler, er sei weg, und an seiner Stelle ${NEWS('greift, wirft, sammelt und zündelt')} nun eine richtige Götterhand. Wer Black &amp; White gespielt hat, versteht sofort, warum das eine Nachricht wert war. Ohne Hand ist ein Gott nur eine sehr gut informierte Verwaltung.</p>
<p>Wir haben auch so eine Hand gebaut, gegen dasselbe Heimweh. Trotzdem kann man die beiden Spiele kaum verwechseln. Das liegt an einer Frage, die beide verschieden beantworten: Was hat uns damals eigentlich gefehlt, wenn wir nach dem Ausschalten noch an unser Dorf dachten? Fata Deum sagt: die Macht über viele. Wir sagen: das Gegenüber.</p>
<p>Damit du weißt, wer hier spricht: {name} ist unser Spiel. Fata Deum haben wir nicht gespielt, sondern Shopseite, Entwicklernotizen und Kritiken gelesen, Stand 27. Dezember 2026. Beide Spiele sind unfertig. Fata Deum haben schon viele Fremde beurteilt, unseres noch niemand.</p>
<h2>Tagsüber wundern, nachts erhören</h2>
<p>Die beste Idee von Fata Deum ist sein Arbeitstag. Bei Sonne packst du Sterbliche, segnest oder erschreckst sie, reißt Bäume aus und wirfst, was dir in die Finger kommt. Nachts wird es still. Dann schickst du den Leuten Träume, in denen du sie zu Extraschichten oder zum Überfall auf die Nachbarn überredest, und hörst dir ihre Gebete an. Laut ${PCG} geht das in Runden vor sich. Seit einem frühen Update darfst du auch ${NEWS('nachts zupacken')}, der Rhythmus aber ist geblieben.</p>
<p>Ein Dorf gehört dir, sobald die Hälfte seiner Bewohner an dich glaubt, ob aus Liebe oder aus Angst. Das ist angenehm direkt. Du gewinnst Köpfe, nicht Häuser. PC Games sah allerdings auch die Kehrseite: Die Gebete wiederholen sich, und nach einer Weile komme man sich vor wie der Diener seiner eigenen Gläubigen.</p>
<p>In {name} gibt es keine Gebete zum Abarbeiten. Gebetet wird am Altar, und heraus kommt Mana. Dafür rechnet unser Spiel mit Eindruck. An jeder fremden Stadt steht eine Zahl, und wenn deine Stadt schöner ist, packen drüben die Leute ihre Sachen. Du musst also bauen, wo Fata Deum dich überreden lässt. Wer lieber mit Menschen spielt als mit Bauplätzen, ist dort besser aufgehoben.</p>
${shot(c, 'how-lift', 'Die Hand in {name}. Auch sie greift sich Leute, Bäume und Felsen, nur betet hier niemand mit Wunschzettel.')}
<h2>Vier Götter und drei</h2>
<p>Allein auf der Insel bist du in keinem der beiden Spiele. Fata Deum stellt dir vier Rivalen hin, zuständig für Gewalt, Täuschung, Fruchtbarkeit und Vergnügen. ${GL} hat sich über ihre Sticheleien amüsiert. Gewonnen wird laut PC Games über acht Prüfungen des Schicksals, bei denen du jedes Mal unter drei Aufgaben wählst: mehr Gläubige, mehr Siedlungen, gewonnene Schlachten.</p>
<p>Bei uns heißen die Rivalen Hromm, Ioshi und Tezca, sie wohnen in einer Geschichte über acht Länder, und jeder will etwas anderes von dir. Ioshi zum Beispiel möchte gar nicht kämpfen. Sie möchte schöner sein als du, was als Kriegserklärung unterschätzt wird. Im freien Spiel gibt es diese Persönlichkeiten nicht, dort spielt der Computer drei Haltungen: kriegerisch, prächtig und listig.</p>
<p>Eine Kampagne hat Fata Deum bisher nicht. Laut PC Games war sie einmal über Kickstarter versprochen, zum Start gab es stattdessen vier von Hand gebaute Inseln und freies Spiel. In den Notizen bis Dezember 2026 haben wir sie nicht gefunden. Wer eine Geschichte sucht, muss dort also warten. Wer keine braucht, bekommt vier Inseln, auf denen niemand dazwischenredet.</p>
<h2>Das Tier, das nicht kommt</h2>
<p>Im März 2025 fragte jemand im Steam-Forum, ob es eine Kreatur geben werde wie damals. Ein Entwickler antwortete freundlich und ohne Umschweife: ${TALK('derzeit nicht geplant')}, tut mir leid. PC Games hörte ein halbes Jahr später auf der Gamescom, so ein Tier sei ein Ziel für später, wenn alles gut laufe. Ankündigungen dazu fanden wir seitdem keine.</p>
<p>Das ist eine ehrliche Auskunft, und sie ist billig zu kritisieren, solange man selbst keine Kreatur bauen muss. Wir haben eine gebaut und können berichten: Sie ist die halbe Arbeit, und danach frisst sie dir das Korn weg. In {name} wählst du unter fünf Tieren, ziehst dein Jungtier groß und siehst ihm an, wie du es behandelst. Es hilft beim Bauen, tanzt in fremden Dörfern oder klaut dort. Genau darin liegt der Unterschied zwischen den beiden Spielen. Ein Volk verehrt dich. Ein Tier hat eine Meinung zu dir.</p>
<p>Fata Deum bietet dafür etwas, das wir nicht haben. Seit diesem Jahr kannst du dort in einen ${NEWS('Helden hineinschlüpfen')} und selbst durchs Getümmel laufen. Dazu kommen Dämonen, Zombies aus Verstorbenen und Kugeln voller Feuer oder Wasser, die man lädt, trägt und wirft. Unsere Insel geht es da deutlich bürgerlicher an.</p>
${pull('Ein Volk verehrt dich. Ein Tier hat eine Meinung zu dir.')}
<h2>Gut und Böse sieht man beiden an</h2>
<p>Ob du ein warmherziger Gott bist oder ein Tyrann, zeigt sich in Fata Deum an der Landschaft, die aufblüht oder verdirbt, und inzwischen auch an der Hand. Bei uns ist es genauso: Himmel, Häuser, Hände, Gesichter. An dieser Stelle hat das alte Black &amp; White einfach recht behalten. Man will nicht in einer Tabelle nachlesen, was man angerichtet hat. Man will es aus dem Fenster sehen.</p>
<h2>Wie fertig ist das?</h2>
<p>Fata Deum ist seit dem 15. September 2025 im Early Access. ${STEAM('Ein Jahr')} war einmal der Plan, das ist um. Ein Datum für die fertige Fassung nennt der Rückblick vom 7. Dezember 2026 nicht, wohl aber größere Schritte für 2027. Auf Steam sind 60 Prozent von 420 Rezensionen positiv. PC Games war im September 2025 ernüchtert und meinte, das brauche noch Zeit, sah aber Potenzial. GameLuster empfahl es zur selben Zeit als für einen frühen Zugang erstaunlich komplett, lobte Stil und vertonte Einführung und bemängelte Einbrüche der Bildrate in großen Siedlungen. Beide Tests sind älter als vierzehn Aktualisierungen. Schau also lieber in neue Rezensionen als in alte Noten.</p>
<p>Und wir? {name} erzählt seine acht Länder zu Ende, kostet nichts und läuft im Browser, auch auf dem Handy. Es spricht aber niemand, denn Stimmen gibt es noch keine. Es kann Deutsch und Englisch, Fata Deum zwölf Sprachen. Deine Spielstände verschwinden, wenn du die Browserdaten löschst. Und kein einziger Fremder hat es bisher getestet. Unsere eigene Begeisterung zählt da ungefähr so viel wie die einer Mutter beim Schultheater.</p>
<h2>Beide nebeneinander</h2>`,
  en: (c) => `
<p>In August 2026 a game from Germany was given its hand. Until then a small glowing imp had stood in for the mouse pointer in Fata Deum. Then the developers announced that it was gone, and in its place a proper divine hand now ${NEWS('grabs, throws, gathers and burns')}. Anyone who has played Black &amp; White understands at once why that was news. Without a hand, a god is merely a very well informed administration.</p>
<p>We have built a hand like that too, against the same homesickness. Even so, nobody is likely to confuse the two games, and the reason is a question they answer differently. What was it that we missed, back then, when the computer was off and we were still thinking about our village? Fata Deum says: power over many. We say: somebody on the other side.</p>
<p>So that you know who is talking: {name} is our game. We have not played Fata Deum. We have read its store page, the developers’ notes and the reviews, as of 27 December 2026. Both games are unfinished. Plenty of strangers have judged Fata Deum by now, and nobody has judged ours.</p>
<h2>Wonders by day, prayers by night</h2>
<p>The best idea in Fata Deum is its working day. While the sun is up you pick up mortals, bless or frighten them, uproot trees and throw whatever comes to hand. At night things go quiet. You send people dreams that talk them into extra shifts or into raiding the neighbours, and you listen to their prayers. According to ${PCG} this part is played in turns. Since an early update you may ${NEWS('use your hands at night')} as well, but the rhythm has stayed.</p>
<p>A village is yours as soon as half of its people believe in you, be it out of love or out of fear. That is pleasantly direct. You win heads, not houses. PC Games saw the other side of it too: the prayers repeat themselves, and after a while you start to feel like the servant of your own faithful.</p>
<p>There are no prayers to work through in {name}. People pray at the altar, and what comes out is mana. Our game counts impressiveness instead. Every foreign town has a number, and once your own town is more beautiful than that, people over there begin to pack. So we make you build where Fata Deum lets you persuade. If you would rather play with people than with building plots, you are better off there.</p>
${shot(c, 'how-lift', 'The hand in {name}. It picks up people, trees and rocks as well, only nobody here prays with a wish list.')}
<h2>Four gods and three</h2>
<p>You are not alone on the island in either game. Fata Deum gives you four rivals, in charge of violence, deceit, fertility and pleasure. ${GL} enjoyed their bickering. According to PC Games you win by way of eight trials of fate, each of which lets you choose one of three tasks: more followers, more settlements, battles won.</p>
<p>Our rivals are called Hromm, Ioshi and Tezca. They live in a story that spans eight lands, and each of them wants something different from you. Ioshi, for one, has no wish to fight. She wishes to be more beautiful than you, which is underrated as a declaration of war. You will not meet these characters in free play, where the computer takes one of three attitudes instead: warlike, splendid or cunning.</p>
<p>Fata Deum has no campaign so far. PC Games reports that one was promised on Kickstarter; what came at launch were four islands made by hand, and free play. We could not find it in the notes up to December 2026 either. If you are after a story, that means waiting. If you need none, you get four islands on which nobody interrupts you.</p>
<h2>The animal that is not coming</h2>
<p>In March 2025 somebody asked in the Steam forum whether there would be a creature, as in the old days. A developer replied kindly and without beating about the bush: ${TALK('not planned right now')}, sorry. Half a year later PC Games was told at Gamescom that such an animal was a goal for later, if things went well. We have found no announcement since.</p>
<p>It is an honest answer, and an easy one to criticise as long as you do not have to build a creature yourself. We have built one and can report that it is half the work, and that afterwards it eats your grain. In {name} you choose one of five animals, raise it from a cub and can tell by its looks how you have treated it. It helps with the building, dances in foreign villages or steals there. This is where the two games really part. A people worships you. An animal has an opinion of you.</p>
<p>In return Fata Deum offers something we do not have. Since this year you can ${NEWS('slip into a hero')} and walk through the turmoil yourself. There are demons too, zombies made from the departed, and orbs full of fire or water that you charge, carry and throw. By comparison our island is a rather respectable neighbourhood.</p>
${pull('A people worships you. An animal has an opinion of you.')}
<h2>Good and evil show in both</h2>
<p>Whether you are a warm-hearted god or a tyrant can be seen in Fata Deum from the landscape, which blossoms or rots, and by now from the hand as well. It is the same with us: sky, houses, hands, faces. On this point the old Black &amp; White was simply right. Nobody wants to look up in a table what they have done. They want to see it from the window.</p>
<h2>How finished is it?</h2>
<p>Fata Deum has been in early access since 15 September 2025. The plan was once ${STEAM('about a year')}, and that is over. The developers’ review of the year, dated 7 December 2026, names no date for the finished version, though it does promise larger steps for 2027. On Steam, 60 per cent of 420 reviews are positive. In September 2025 PC Games came away sobered and thought it needed more time, but saw potential. GameLuster recommended it the same month as remarkably complete for early access, praised the style and the spoken tutorial, and faulted a frame rate that dropped in large settlements. Both reviews are older than fourteen updates, so trust recent reviews more than old scores.</p>
<p>And ours? {name} tells its eight lands to the end, costs nothing and runs in the browser, on a phone as well. But nobody speaks, because there are no voices yet. It knows English and German, where Fata Deum has twelve languages. Your saved games vanish when you clear the data of your browser. And not a single stranger has tested it. Our own enthusiasm counts for about as much as a mother’s at the school play.</p>
<h2>Both side by side</h2>`,
};
const ROWS = {
  de: [
    ['Was es sein will', 'Göttersimulation, „inspiriert von den Götterspielen von einst“', 'Götterspiel mit Aufbau, Kreatur und Kampagne'],
    ['Die Hand', 'seit August 2026, greift Leute, Bäume, Feuerkugeln', 'greift Leute, Bäume, Felsen, Vorräte'],
    ['Städte gewinnen', 'die Hälfte der Bewohner bekehren', 'mit Eindruck anlocken oder mit Soldaten erobern'],
    ['Gegner', 'vier Götter, auch ohne spielbar', 'drei Götter mit Geschichte, bis zu drei Gegner im freien Spiel'],
    ['Kreatur', 'nein, „derzeit nicht geplant“ (März 2025)', 'fünf Tiere zur Wahl'],
    ['Kampagne', 'noch nicht, vier Inseln und freies Spiel', 'acht Länder, dazu freies Spiel'],
    ['Selbst durchs Dorf laufen', 'ja, als Held', 'nein'],
    ['Sprachen', 'zwölf, gesprochen wird Englisch', 'Deutsch und Englisch, ohne Stimmen'],
    ['Läuft auf', 'Windows', 'Browser, auch am Handy'],
    ['Zustand', 'Early Access seit September 2025', 'neu, noch von niemandem außerhalb getestet'],
    ['Preis', 'rund 30 Euro, mehrfach im Angebot', 'kostenlos'],
  ],
  en: [
    ['What it wants to be', 'a god sim, “inspired by the god games of old”', 'a god game with building, a creature and a campaign'],
    ['The hand', 'since August 2026, picks up people, trees, orbs of fire', 'picks up people, trees, rocks, supplies'],
    ['Winning towns', 'convert half of the inhabitants', 'attract people by impressiveness, or conquer with soldiers'],
    ['Opponents', 'four gods, can be played without them', 'three gods with a story, up to three rivals in free play'],
    ['Creature', 'no, “not planned right now” (March 2025)', 'five animals to choose from'],
    ['Campaign', 'not yet; four islands and free play', 'eight lands, and free play'],
    ['Walking through the village yourself', 'yes, as a hero', 'no'],
    ['Languages', 'twelve, spoken in English', 'English and German, without voices'],
    ['Runs on', 'Windows', 'a browser, on a phone too'],
    ['State', 'early access since September 2025', 'new, not yet tested by anybody outside'],
    ['Price', 'about 30 euros, on sale several times', 'free'],
  ],
};

export default {
  text: {
    en: {
      title: 'Fata Deum or {name}? Two god games compared', description: 'Fata Deum and {name} are after the same homesickness for Black & White. What each can do, what is missing, and which god game is worth your time.',
      h: 'Fata Deum and {name}: two answers to the same longing', kicker: 'Comparison: god games in December 2026', p: 'Fata Deum gives you a crowd of followers and a lively night shift, {name} an animal of your own and a story. If you want to rule over people, take Fata Deum. If you want somebody on the other side, take ours. Here is why, and what is not right yet about either.',
      teaser: 'Both have brought back the hand. One game fills it with followers, the other with an animal that has an opinion of you.',
      'th.other': 'Fata Deum', 'table.note': 'As of 27 December 2026. Facts about Fata Deum from Steam, GOG and the developers’ notes; regular price in Germany, 35 per cent off until 4 January. The store page says the price will probably rise during early access.',
      'who.h': 'Which one for whom?', 'who.a.h': 'Fata Deum if …', 'who.a': '… your heart is with the people. Converting them, whispering into their dreams, walking among them as a hero, zombies in the evening: it has more of that than we do. You should own a Windows computer and enjoy watching a game grow.', 'who.b.h': '{name} if …', 'who.b': '… you want to raise an animal, build a town in peace and find out how the story ends. Not liking it will cost you nothing.',
      'src.h': 'Sources and small print', 'src.p': 'Read on 27 December 2026: {list}.', 'src.note': 'We make {name} and earn nothing from the links. Fata Deum is a game by 42 Bits Entertainment, published by Aerosoft. All names belong to their owners, and we are not connected with them. Fata Deum does not call itself the official successor of another game either.',
    },
    de: {
      title: 'Fata Deum oder {name}? Zwei Götterspiele im Vergleich', description: 'Fata Deum und {name} wollen dasselbe Heimweh nach Black & White stillen. Was beide können, was fehlt und für wen sich welches Götterspiel lohnt.',
      h: 'Fata Deum und {name}: zwei Antworten auf dieselbe Sehnsucht', kicker: 'Vergleich: Götterspiele im Dezember 2026', p: 'Fata Deum gibt dir viele Gläubige und eine lebhafte Nachtschicht, {name} ein eigenes Tier und eine Geschichte. Willst du über Menschen herrschen, nimm Fata Deum. Willst du ein Gegenüber, nimm unseres. Hier steht, warum, und was an beiden noch nicht stimmt.',
      teaser: 'Beide haben die Hand zurückgebracht. Das eine Spiel füllt sie mit Gläubigen, das andere mit einem Tier, das eine Meinung zu dir hat.',
      'th.other': 'Fata Deum', 'table.note': 'Stand 27. Dezember 2026. Angaben zu Fata Deum von Steam, GOG und aus den Entwicklernotizen; regulärer Preis in Deutschland, bis 4. Januar 35 Prozent weniger. Der Preis soll laut Shopseite während des Early Access wahrscheinlich steigen.',
      'who.h': 'Welches für wen?', 'who.a.h': 'Fata Deum, wenn …', 'who.a': '… dir das Volk am Herzen liegt. Bekehren, in Träume flüstern, als Held mitlaufen, abends Zombies: Davon hat es mehr als wir. Du solltest einen Windows-Rechner haben und Freude daran, einem Spiel beim Wachsen zuzusehen.', 'who.b.h': '{name}, wenn …', 'who.b': '… du ein Tier großziehen, in Ruhe eine Stadt bauen und wissen willst, wie die Geschichte ausgeht. Es kostet dich nichts, es nicht zu mögen.',
      'src.h': 'Quellen und Kleingedrucktes', 'src.p': 'Gelesen am 27. Dezember 2026: {list}.', 'src.note': 'Wir machen {name} und verdienen an den Links nichts. Fata Deum ist ein Spiel von 42 Bits Entertainment, erschienen bei Aerosoft. Alle Namen gehören ihren Inhabern, wir sind mit ihnen nicht verbunden. Auch Fata Deum bezeichnet sich nicht als offiziellen Nachfolger eines anderen Spiels.',
    },
  },
  body(c) {
    const { t } = c, list = [STEAM('Steam'), NEWS(c.lang === 'de' ? 'Entwicklernotizen' : 'the developers’ notes'), TALK(c.lang === 'de' ? 'Forum' : 'the forum'), GOG, PCG, GL].join(', ');
    return article(c, `${STORY[c.lang](c).replaceAll('{name}', esc(c.name))}
${table(['', t('th.other'), c.name], ROWS[c.lang])}
<p class="small">${t('table.note')}</p>
<h2>${t('who.h')}</h2>${box([[t('who.a.h'), t('who.a')], [t('who.b.h'), t('who.b')]])}
<p>${c.lang === 'de' ? `Suchst du breiter, stehen in <a href="${c.to('alternatives')}">Spiele wie Black &amp; White 2</a> sieben weitere. Wie nah wir dem Klassiker kommen, zeigt der <a href="${c.to('compare')}">Vergleich mit dem alten Spiel</a>.` : `If you want a wider choice, <a href="${c.to('alternatives')}">Games like Black &amp; White 2</a> has seven more. How close we come to the classic is covered in the <a href="${c.to('compare')}">comparison with the old game</a>.`}</p>
<p class="last"><a class="play" href="${c.to('play')}">${t('play')}</a></p>
<div class="small"><h2>${t('src.h')}</h2><p>${t('src.p', { list })}</p><p>${t('src.note')}</p></div>`, pic(c.root, 'top-fatadeum', { alt: '', sizes: '100vw', eager: true }));
  },
};
