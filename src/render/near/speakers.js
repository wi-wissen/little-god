// Who walks through the town under a name of the campaign, and who sat for that portrait: one table for the game (cast.js), the portraits
// (scripts/people/portraits.mjs) and the pictures of the speakers (ui/art/tones.js). Everybody not named here keeps the drawn head and walks as somebody of the people (near/index.js standIn).

/** Name of sim/data/lines.js → person of CAST. Never one twice, nobody of the story, no god. The sex in the simulation does not matter. @type {Record<string, string>} */
export const FIXED = {
  // land 1, 2
  cousin: 'baker', pim: 'porter', lotte: 'lindra-spinner', hein: 'elder',
  // land 3, 4
  icenose: 'fjell-shepherdess', grit: 'fjell-steadwife', ulf: 'fjell-carpenter', jorun: 'fjell-singer', enna: 'soldier-fjell-bow', bathkeeper: 'fjell-herder',
  // land 5, 6
  kio: 'seidin-calligrapher', principal: 'seidin-silkwife', cherrylady: 'seidin-flowerwife', herald: 'ash-stargazer', anju: 'seidin-gardener', bo: 'soldier-seidin-sword', umi: 'seidin-priest', nuri: 'priestess', rako: 'ash-priest',
  // land 7, 8
  ixa: 'ash-braider', kolm: 'soldier-ash-sword', sefa: 'ash-shellwife', pok: 'ash-quarryman', teo: 'smith',
};
/** Whose picture is painted and who walks about all the same: the person that comes closest to the painting. @type {Record<string, string>} */
export const SEEN = { hromm: 'soldier-fjell-sword' };
