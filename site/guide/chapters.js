// The special issue: two books, their chapters and addresses. routes.js, shell.js, the list beside the text, back and forth and the search all follow from this table.
// `ready`: the page exists and is linked. Without it a chapter only stands in the list of contents. `needs`: as in routes.js.

/** The first chapter of a book is its cover with the contents; `at`: folder of the book, the others lie below it */
export const BOOKS = {
  guide: { at: { en: 'guide/', de: 'de/handbuch/' }, chapters: [
    { id: 'guide' },
    { id: 'guide-start', at: { en: 'first-ten-minutes', de: 'die-ersten-zehn-minuten' }, ready: 1 },
    { id: 'guide-hand', at: { en: 'hand-and-controls', de: 'hand-und-steuerung' }, ready: 1 },
    { id: 'guide-people', at: { en: 'town-and-people', de: 'stadt-und-bewohner' }, ready: 1 },
    { id: 'guide-goods', at: { en: 'resources', de: 'rohstoffe' }, ready: 1 },
    { id: 'guide-buildings', at: { en: 'buildings', de: 'gebaeude' }, ready: 1 },
    { id: 'guide-impress', at: { en: 'impressiveness-and-influence', de: 'eindruck-und-einfluss' }, ready: 1 },
    { id: 'guide-sides', at: { en: 'good-and-evil', de: 'gut-und-boese' }, ready: 1 },
    { id: 'guide-creature', at: { en: 'creature', de: 'kreatur' }, ready: 1 },
    { id: 'guide-army', at: { en: 'army-and-walls', de: 'heer-und-mauern' }, ready: 1 },
    { id: 'guide-miracles', at: { en: 'miracles', de: 'wunder' }, ready: 1 },
    { id: 'guide-tribute', at: { en: 'tribute', de: 'tribut' }, ready: 1 },
    { id: 'guide-gods', at: { en: 'rival-gods', de: 'gegnerische-goetter' }, ready: 1 },
    { id: 'guide-free', at: { en: 'free-play', de: 'freies-spiel' }, ready: 1 },
    { id: 'guide-index', at: { en: 'a-to-z', de: 'a-bis-z' }, ready: 1 },
  ] },
  // Lands in the order of the journey
  walkthrough: { at: { en: 'walkthrough/', de: 'de/komplettloesung/' }, chapters: [
    { id: 'walkthrough' },
    { id: 'walk-beach', at: { en: 'the-beach', de: 'der-strand' }, ready: 1 },
    { id: 'walk-cove', at: { en: 'small-bay', de: 'kleine-bucht' }, ready: 1 },
    { id: 'walk-fjell', at: { en: 'fjell', de: 'fjell' }, ready: 1 },
    { id: 'walk-highfjell', at: { en: 'high-fjell', de: 'hoher-fjell' }, ready: 1 },
    { id: 'walk-blossom', at: { en: 'blossom-coast', de: 'bluetenkueste' }, ready: 1 },
    { id: 'walk-lake', at: { en: 'the-silent-lake', de: 'der-stille-see' }, ready: 1 },
    { id: 'walk-black', at: { en: 'black-beach', de: 'schwarzer-strand' }, ready: 1 },
    { id: 'walk-lindra', at: { en: 'lindra', de: 'lindra' }, ready: 1 },
  ] },
};
for (const [book, b] of Object.entries(BOOKS)) b.chapters.forEach((c, n) => Object.assign(c, { book, n }));
BOOKS.guide.chapters[0].ready = BOOKS.walkthrough.chapters[0].ready = 1;

export const CHAPTERS = Object.fromEntries(Object.values(BOOKS).flatMap((b) => b.chapters).map((c) => [c.id, c]));
const folder = ({ book, at }, lang) => BOOKS[book].at[lang] + (at ? `${at[lang]}/` : '');
/** For routes.js: only what is ready */
export const BOOK_ROUTES = Object.fromEntries(Object.values(CHAPTERS).filter((c) => c.ready).map((c) => [c.id, { en: folder(c, 'en'), de: folder(c, 'de'), ...(c.needs ? { needs: c.needs } : {}) }]));
/** Where the words for the search lie, seen from the root */
export const searchFile = (book, lang) => `${BOOKS[book].at[lang]}search.json`;
