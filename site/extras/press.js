// Facts for people who write about the game: the same words on the page and in the text file of the press kit.

import { BRAND } from '../../src/brand.js';

const N = BRAND.name;
export const PRESS = {
  de: {
    facts: [['Name', N], ['Art', 'Götterspiel mit Aufbau, Strategie und einer Kreatur zum Erziehen'], ['Läuft auf', 'Browser, am Rechner und auf dem Handy, ohne Installation'], ['Preis', 'Kostenlos, ohne Werbung und ohne Käufe'], ['Sprachen', 'Deutsch und Englisch, nur Text, noch keine Stimmen'], ['Umfang', 'Eine Geschichte in acht Ländern, dazu ein Editor für eigene'], ['Stand', 'In Arbeit'], ['Von', 'Julian Dorn, mit Hilfe von KI bei Programm, Bildern und Texten']],
    short: `${N} ist ein kostenloses Götterspiel im Browser. Du bist Gott, erziehst ein Tierkind zum Riesen und gewinnst acht Länder durch Schönheit oder durch Gewalt.`,
    long: [`In ${N} betet eine Familie, und eine Hand kommt aus dem Himmel. Die Hand bist du. Du reißt Bäume aus, setzt Häuser, malst Wunder in die Luft und ziehst eine von fünf Kreaturen auf: Löwe, Rothirsch, Panda, Pinguin oder Menschenaffe. Was du ihr durchgehen lässt, wird sie wieder tun, auch wenn sie höher ist als deine Häuser.`, 'Fremde Städte lassen sich mit Schönheit gewinnen oder mit Katapulten. Drei andere Götter haben etwas dagegen. Je nachdem, wie du spielst, blüht das Land oder es wird zum kalten Moor, und deine Leute sehen dir an, was für ein Gott du bist.', `In seinen Spielregeln steht ${N} in der Tradition der Götterspiele der Jahrtausendwende. Welt, Figuren, Geschichte und Bilder sind eigene.`],
    use: ['Die Bilder dürft ihr in Berichten über das Spiel frei verwenden, auch zugeschnitten. Als Quelle reicht „Little God / Julian Dorn“.', 'Name und Logo dürft ihr in Berichten über das Spiel zeigen, das Logo bitte unverändert.', 'Videos und Streams vom Spiel sind willkommen, auch mit Werbung.'],
  },
  en: {
    facts: [['Name', N], ['Kind', 'God game with town building, strategy and a creature to raise'], ['Runs on', 'Browser, on computers and phones, nothing to install'], ['Price', 'Free, no advertising, nothing to buy'], ['Languages', 'English and German, text only, no voices yet'], ['Size', 'One story in eight lands, and an editor for your own'], ['State', 'In progress'], ['By', 'Julian Dorn, with the help of AI for code, pictures and texts']],
    short: `${N} is a free god game in the browser. You are God, raise a cub into a giant and win eight lands with beauty or by force.`,
    long: [`In ${N} a family prays and a hand comes down from the sky. That hand is you. You uproot trees, set down houses, draw miracles in the air and raise one of five creatures: lion, red deer, panda, penguin or ape. Whatever you let it get away with, it will do again, even once it is taller than your houses.`, 'Foreign towns can be won with beauty or with catapults. Three other gods object. Depending on how you play, the land blossoms or turns into a cold moor, and your people can tell what kind of god you are.', `In its rules ${N} stands in the tradition of the god games from around the year 2000. World, characters, story and pictures are its own.`],
    use: ['You may use the pictures freely in reports about the game, cropped as well. “Little God / Julian Dorn” is enough as a credit.', 'You may show name and logo in reports about the game; please leave the logo unchanged.', 'Videos and streams of the game are welcome, with advertising too.'],
  },
};
/** @param {'de'|'en'} lang */
export const press = (lang) => { const p = PRESS[lang]; return `${p.facts.map(([a, b]) => `${a}: ${b}`).join('\n')}\n\n${p.short}\n\n${p.long.join('\n\n')}\n\n${p.use.map((u) => `- ${u}`).join('\n')}\n`; };
