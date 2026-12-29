// Why our creature wears no leash. It describes the rules of docs/SPIELREGELN.md, section 11, and may only go online together with them.
// Everything said about our own game is built and tested there; lines in quotation marks are texts of the game (src/i18n). About the old game only what the essay on psychology has read already.
import { esc, pic } from '../html.js';
import { article, box, duo, pull } from './article.js';

const out = (name, url) => `<a class="out" rel="noopener" href="${url}">${name}</a>`;
const SD = out('Slashdot', 'https://games.slashdot.org/story/05/10/25/1558250/review-black-and-white-2'), WO = out('Worthplaying', 'https://worthplaying.com/article/2005/11/4/reviews/28757-pc-review-black-white-2'), HX = out('Hexus', 'https://hexus.net/gaming/reviews/pc/3859-black-white-2/?page=3');

const STORY = {
  de: (c) => `
<p>Der Löwe hat einen Mann in der Pfote. Über seinem Kopf steht: „Ob Menschen nach Huhn schmecken?“ In den meisten Spielen mit einem großen Tier wüsstest du jetzt, was zu tun ist. Bei uns gibt es dafür seit diesem Winter keine Taste mehr. Du kannst ihn festhalten. Dann lässt er den Mann los, sieht dich an und hat immer noch Hunger.</p>
<p>Genau um diesen Hunger geht es. Eine Leine beantwortet die Frage, wie man ein Tier kontrolliert. Wir wollten lieber wissen, warum es das tut. Also haben wir Leine und Klaps aus {name} gestrichen und mussten danach feststellen, dass beide sehr viel Arbeit erledigt hatten.</p>
<h2>Ein Klaps, und fertig</h2>
<p>Das Vorbild kommt aus dem Jahr 2005. In Black &amp; White 2 gab es laut ${SD} für brave Kreaturen eine Bauchmassage und für unartige etwas auf die Backen, dazu laut ${WO} fünf Leinen, vier für Berufe und eine für den freien Willen. ${HX} bemängelte schon damals, dass man Verhalten im Menü einstellt. Was Psychologen von dieser Art Erziehung halten, steht in einem ${`<a href="${c.to('psychology')}">eigenen Artikel</a>`}. Hier geht es darum, was man stattdessen baut.</p>
<p>Zuerst die Ehrenrettung. Der Klaps war eine gute Spielregel. Er ging schnell, er war eindeutig, und auf der Skala stand hinterher, dass er gewirkt hatte. {name} hatte ihn auch. Er hatte nur einen Haken: Der Bauer war gerettet, der Hunger war noch da, und zehn Minuten später stand der nächste Bauer in der Nähe.</p>
<h2>Festhalten, dann etwas Besseres</h2>
<p>Jetzt legst du die Hand auf das Tier und hältst still. Nach gut einer halben Sekunde schließt sie sich, und was es gerade tat, hört auf. Bis zu vier Sekunden nimmt es dir das nicht übel. „Schon gut, ich halte ja still“, denkt es. Danach wird aus Halten Festsetzen, das Vertrauen sinkt, und nach zwölf Sekunden strampelt es sich frei.</p>
<p>Gelernt hat es bis dahin nichts. Das ist Absicht. Erst wenn du ihm innerhalb von zehn Sekunden etwas anderes hinlegst, etwa einen Haufen Korn oder den Ball, verschiebt sich etwas: Leute mag es nun ein wenig weniger, Korn ein wenig mehr. Das dauert länger als ein Klaps, und wer das Korn erst holen muss, hat verloren. Man fängt an, vorher daran zu denken. Mehr wollten wir gar nicht.</p>
<h2>Es schaut dir auf die Finger</h2>
<p>Die folgenreichste Regel passt in einen Satz. Was deine Hand in Sichtweite des Tiers dreimal tut, probiert es selbst. Du gießt Felder, es gießt Felder. Du trägst Vorräte ins Lager, es trägt Vorräte ins Lager. Du wirfst Leute ins Meer.</p>
<p>Seitdem lässt sich nicht mehr so bequem ein Heiliger mit einem schlechten Tier sein. Oft genug ist das Tier bloß aufmerksam. Üben muss es trotzdem, und Anfänger machen Fehler. „Das Feld ist trocken, ich bin nass“, meldet es dann. Bist du dabei, lernt es doppelt so schnell.</p>
${pull('Oft genug ist das Tier bloß aufmerksam.')}
<h2>Unarten haben einen Grund</h2>
<p>Drei schlechte Eigenschaften kann es entwickeln, und keine davon ist Pech. Gier kommt vom Überfüttern oder von langem Hunger. Missgunst kommt, wenn du es für Gemeinheiten lobst oder zwei Tage lang nur für andere da bist. Dann kippt es den Schmuck auf dem Platz um und denkt: „Das gucken alle an. Mich nicht.“ Trotz kommt von Dauerarbeit und zu vielen Befehlen. Ein trotziges Tier sagt Nein und geht in die andere Richtung.</p>
<p>Auf seiner Karte steht jeweils, woher es kommt und was hilft. Fällt der Grund weg, geht die Unart zurück, und zwar langsam, wenn du wegschaust, und in etwa zehn Minuten, wenn du dir Zeit nimmst. Für einen bösen Gott ist das übrigens kein Fehler, sondern ein Angebot. Ein gieriges Tier schleppt aus fremden Lagern bis zum Doppelten fort.</p>
<h2>Zwei Erzieher, keine Einigkeit</h2>
<p>Erklären kann eine Hand nicht. Das übernehmen Flaum und Ruß, die beiden Ratgeber, die ohnehin zu allem etwas sagen. Du kannst einen von ihnen zu deinem Tier setzen oder gleich beide. Hat es jemanden gefressen, bemerkt Flaum: „Der hatte noch Termine.“ Ruß sieht eher ein Problem der Ausführung: „Mit Schuhen. Man isst sie ohne Schuhe.“</p>
${duo(c, 'Flaum ist für das Gute zuständig, Ruß für den Rest. Sitzen beide beim Tier, kommt von jedem die Hälfte an.')}
<p>Bei Flaum lernt es Gutes anderthalbmal so schnell und greift dafür seltener an. Bei Ruß ist es umgekehrt, und die Arbeit bleibt öfter liegen. Eltern werden das Verfahren kennen.</p>
<h2>Vertrauen ist keine Güte</h2>
<p>Unter allem liegt eine Zahl, die wir Vertrauen nennen. Sie wächst, wenn du das Tier aus der Hand fütterst, tröstest und mit ihm arbeitest, und sie sinkt bei Hunger und im Dauerdienst. Satt bleibt es rund elf Minuten. Sie sagt, wie sehr es dir folgt. Ob es ein gutes Tier ist, sagt sie nicht. Aus beidem ergeben sich vier Wesen.</p>
${box([
    ['Beschützerin', 'Gut, und sie vertraut dir. Sie hilft ungefragt und stellt sich vor ihre Leute.'],
    ['Angsthase', 'Gut, aber ohne Vertrauen. Lieb ist sie, nur vor jedem Feind läuft sie weg.'],
    ['Komplizin', 'Böse, und sie vertraut dir. Sie ist gemein, und zwar genau dort, wo deine Hand ist.'],
    ['Tyrannin', 'Böse, ohne Vertrauen. Sie schlägt härter zu, gehorcht schlecht und plündert auch bei dir.'],
  ])}
<p>Die Komplizin ist uns die liebste. Sie wird nicht gequält, sie ist auch nicht traurig. Sie hat einen schlechten Chef, den sie großartig findet.</p>
<h2>Der Augenblick, in dem sie nicht mehr hört</h2>
<p>Eine gutmütige Kreatur kämpft, ohne zu töten. Wen sie besiegt, der legt die Waffen weg, geht nach Hause und wird zwei Tage lang nicht wieder eingezogen. Ziehen in dieser Zeit Leute aus seiner Stadt zu dir, kommt er oft mit. Schwierig wird es, wenn Feinde vor ihren Augen ihre Leute erschlagen. Jeder Tote treibt ihre Verzweiflung hoch, bis über ihr nur noch steht: „NICHT MEINE LEUTE!“ Dreißig Sekunden lang nimmt sie dann keinen Befehl mehr an.</p>
<p>Was in diesen dreißig Sekunden geschieht, hast du vorher entschieden. Die meisten Kreaturen schlagen jetzt um sich und töten, auch die gutmütige von eben, allerdings gehen sie nur auf Soldaten und fremde Kreaturen los. Eine böse kennt diese Verzweiflung gar nicht. Wer so getobt hat, ist danach einen Tag lang still und braucht Trost. Eine durch und durch gute tötet auch jetzt nicht. Sie wirft sich vor ihre Leute, fängt deren Treffer ab und brüllt den Angreifern die Waffen aus der Hand. Das kostet sie viel Leben. Eine Ausnahme gibt es nicht. Dafür sorgt ein Test, der ihr zwei Spieltage lang alles befiehlt, was grausam ist, und darauf besteht, dass niemand stirbt.</p>
<h2>Was dabei verloren geht</h2>
<p>Einiges. Der Klaps war in einer Sekunde verstanden, Vertrauen muss man erklären. Früher ließ sich alles Gelernte im Menü verstellen. Heute zeigt es nur noch, was das Tier mag und warum. Fünf Abmachungen darfst du treffen, „Menschen isst man nicht“ zum Beispiel. Ein Tier, das dir ganz vertraut, hält sich von sich aus immer daran, eines, das dich kaum kennt, meistens. Wer ein Werkzeug möchte, wird das umständlich finden, und er hat recht.</p>
<p>Ganz konsequent waren wir auch nicht. Die festen Rollen gibt es weiter, denn manchmal braucht man einfach einen Baumeister. Und statt der Leine liegt jetzt eine Lieblingsdecke auf der Wiese, in deren Nähe das Tier von sich aus bleibt. Man kann das eine Leine ohne Seil nennen. Der Unterschied ist, dass es weglaufen darf, wenn du es rufst, und nach einer Minute von selbst heimgeht.</p>
<p>Ob das alles trägt, wissen wir noch nicht. Außer uns hat es niemand gespielt, und Zahlen, die im Test stimmen, können sich in der Hand falsch anfühlen. Wirft dein Löwe also zum dritten Mal jemanden ins Meer, obwohl du ihm nur Gutes beigebracht hast, dann überleg kurz, was er gestern gesehen hat.</p>`,
  en: (c) => `
<p>The lion has a man in its paw. Above its head it says: “Do people taste like chicken?” In most games with a large animal you would now know what to do. In ours there has been no button for it since this winter. You can hold the lion. It will let go of the man, look at you, and still be hungry.</p>
<p>That hunger is the point. A leash answers the question of how to control an animal. We were more interested in why it does what it does. So we took the leash and the slap out of {name}, and found out afterwards how much work the two of them had been doing.</p>
<h2>One slap and done</h2>
<p>The model for it dates from 2005. In Black &amp; White 2, according to ${SD}, good creatures had their tummies rubbed and naughty ones had their cheeks slapped. On top of that, ${WO} counted five leashes, four for trades and one for free will. ${HX} complained even then that behaviour was something you set in a menu. What psychologists make of such an upbringing is the subject of ${`<a href="${c.to('psychology')}">an article of its own</a>`}. This one is about what to build instead.</p>
<p>A word in defence of the slap first, because it was a good rule. It was quick, it was clear, and afterwards the scale told you that it had worked. {name} had it too. There was only one catch. The farmer had been saved, the hunger was still there, and ten minutes later the next farmer came by.</p>
<h2>Hold it, then offer something better</h2>
<p>Now you lay your hand on the animal and keep still. After a good half second the hand closes, and whatever the creature was doing comes to an end. For up to four seconds it does not mind. “All right, I am holding still,” it thinks. After that, holding turns into holding captive. Trust begins to drain away, and after twelve seconds the creature wriggles free.</p>
<p>So far it has learnt nothing, and that is on purpose. Something shifts only if you put down an alternative within ten seconds, a heap of grain perhaps, or the ball. It now likes people a little less and grain a little more. This takes longer than a slap, and if you still have to fetch the grain you are too late. You begin to think of it beforehand. We were not after anything more than that.</p>
<h2>It is watching your hand</h2>
<p>The rule with the greatest consequences fits into one sentence. Whatever your hand does three times within sight of the animal, the animal will try for itself. You water fields, it waters fields. You carry supplies to the store, it carries supplies to the store. You throw people into the sea.</p>
<p>It has become harder to be a saint with a badly behaved animal. Often enough the animal has merely been paying attention. It still has to practise, and beginners make mistakes. “The field is dry, and I am wet,” it will report. If you are there while it practises, it learns twice as fast.</p>
${pull('Often enough the animal has merely been paying attention.')}
<h2>Bad habits have a reason</h2>
<p>There are three vices it can develop, and none of them is bad luck. Greed comes from overfeeding, or from going hungry for long. Envy comes when you praise it for being mean, or spend two days looking after everybody else. It will then knock over the ornaments in the square and think: “Everyone looks at that. Nobody looks at me.” Defiance comes from endless work and too many orders. A defiant animal says no and walks off the other way.</p>
<p>Its card tells you where a vice comes from and what helps. Take away the reason and the vice fades: slowly if you look the other way, and within about ten minutes if you take the time. An evil god, by the way, may see all this less as a fault than as an offer. A greedy animal carries off up to twice as much from other people’s stores.</p>
<h2>Two tutors who never agree</h2>
<p>A hand cannot explain anything. That job falls to Flaum and Soot, the two counsellors, who have something to say about everything as it is. You can put one of them beside your animal, or both. When it has eaten somebody, Flaum remarks: “He still had plans.” Soot is more concerned with technique: “With the shoes on. You take the shoes off first.”</p>
${duo(c, 'Flaum is in charge of what is good, Soot of the rest. With both beside the animal, half of what each says gets through.')}
<p>With Flaum it learns good things half as fast again, and attacks less often in return. With Soot it is the other way round, and more of the work is left undone. Parents will recognise the arrangement.</p>
<h2>Trust is not the same as kindness</h2>
<p>Beneath it all lies a number we call trust. It grows when you feed the animal from your hand, comfort it and work alongside it, and it shrinks with hunger and endless duty. A full stomach lasts about eleven minutes. It says how closely the animal follows you. It does not say whether the animal is good. The two together make four natures.</p>
${box([
    ['Guardian', 'Good, and it trusts you. It helps without being asked and stands in front of its people.'],
    ['Scaredy-cat', 'Good, but without trust. It is kind, and it runs from every enemy.'],
    ['Accomplice', 'Evil, and it trusts you. It is mean, and exactly where your hand is.'],
    ['Tyrant', 'Evil and without trust. It hits harder, obeys badly and robs your stores as well.'],
  ])}
<p>Our favourite is the accomplice. Nobody torments it, and it is not sad either. It has a terrible boss whom it thinks the world of.</p>
<h2>The moment it stops listening</h2>
<p>A kind creature fights without killing. Those it defeats lay down their arms, go home and are not called up again for two days. If people from their town move to you meanwhile, some of them come along. It gets difficult when enemies cut down its people before its eyes. Each death drives its despair higher, until all that is left above its head is “NOT MY PEOPLE!” For thirty seconds it takes no more orders.</p>
<p>What happens in those thirty seconds you have decided long before. Most creatures now lash out and kill, even the kind one we have just met, though they go only for soldiers and foreign creatures. An evil one does not know this despair at all. After such a fit the animal is quiet for a day and needs comforting. One that is good through and through does not kill even now. It throws itself in front of its people, takes the blows meant for them, and roars the weapons out of the attackers’ hands. This costs it a great deal of life. There are no exceptions. A test sees to that: it spends two days of the game ordering the creature to do everything cruel there is, and insists that nobody dies.</p>
<h2>What gets lost</h2>
<p>Quite a lot. A slap was understood within a second, while trust needs explaining. Everything the animal had learnt used to be adjustable in a menu, which now only shows what it likes and why. You may make five agreements with it, “We do not eat people” for instance. An animal that trusts you completely always keeps them of its own accord, one that hardly knows you keeps them mostly. If you want a tool you will find this laborious, and you will be right.</p>
<p>Nor have we been entirely consistent. The fixed roles are still there, because sometimes you simply need a builder. And where the leash used to be, there is now a favourite blanket on the grass, near which the animal stays of its own accord. You could call that a leash without a rope. The difference is that the creature may leave when you call, and goes home by itself after a minute.</p>
<p>Whether all this holds up we do not know yet. Nobody but us has played it, and numbers that are right in a test can feel wrong in the hand. So if your lion throws somebody into the sea for the third time although you have taught it nothing but good, think for a moment about what it saw yesterday.</p>`,
};

export default {
  text: {
    de: {
      title: 'Kreatur erziehen ohne Leine: so lernt sie in {name}', description: 'Kein Klaps, keine Leine: Wie die Kreatur in {name} durch Festhalten, Vormachen und Vertrauen lernt, woher ihre Unarten kommen und was dabei verloren geht.',
      h: 'Warum unsere Kreatur keine Leine trägt', kicker: 'Aus der Werkstatt: die Kreatur', p: 'Weil eine Leine nur verhindert, was das Tier will, und nichts daran ändert. In {name} hältst du es fest, machst ihm etwas vor und gewinnst sein Vertrauen. Das ist langsamer als ein Klaps und verrät ziemlich viel über dich.',
      teaser: 'Wir haben Leine und Klaps gestrichen. Seitdem schaut uns das Tier auf die Finger, und nicht immer gefällt uns, was es dort sieht.',
      'src.h': 'Quellen und Kleingedrucktes', 'src.p': 'Alles über {name} ist gebaut und geprüft, Stand Dezember 2026; Zahlen können sich noch ändern. Über Black & White 2 schreiben wir nach Tests von 2005, nicht nach Erinnerung.', 'src.note': 'Dieser Text ist kein Erziehungsrat. Black & White 2 ist ein Name seiner Inhaber, wir sind mit ihnen nicht verbunden.',
    },
    en: {
      title: 'Raising a creature without a leash: how {name} does it', description: 'No slap, no leash: how the creature in {name} learns by being held, by watching and by trust, where its bad habits come from, and what gets lost on the way.',
      h: 'Why our creature wears no leash', kicker: 'From the workshop: the creature', p: 'Because a leash only prevents what the animal wants and changes nothing about it. In {name} you hold it, show it how things are done and win its trust. This is slower than a slap, and it gives away a good deal about you.',
      teaser: 'We took out the leash and the slap. Since then the animal has been watching our hands, and we do not always like what it sees there.',
      'src.h': 'Sources and small print', 'src.p': 'Everything said about {name} is built and tested as of December 2026; numbers may still change. What we say about Black & White 2 comes from reviews of 2005, not from memory.', 'src.note': 'This text is not advice on raising children. Black & White 2 is a name belonging to its owners, and we are not connected with them.',
    },
  },
  body(c) {
    const { t } = c;
    return article(c, `${STORY[c.lang](c).replaceAll('{name}', esc(c.name))}
<p class="last"><a class="play" href="${c.to('play')}">${t('play')}</a></p>
<div class="small"><h2>${t('src.h')}</h2><p>${t('src.p')}</p><p>${t('src.note')}</p></div>`, pic(c.root, 'top-raising', { alt: '', sizes: '100vw', eager: true }));
  },
};
