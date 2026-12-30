// A personal name for the card only. Script names must stay free for quests.
// Both names and words follow the same person across loads and languages.
const NAMES = [
  ['Balo', 'Demba', 'Kelo', 'Sori', 'Malun', 'Tano', 'Jalo', 'Kassi', 'Baké', 'Yaro', 'Senu', 'Fola', 'Amadi', 'Malo', 'Daro', 'Nimo'],
  ['Awa', 'Sira', 'Kadi', 'Nali', 'Yéma', 'Fanta', 'Lami', 'Binta', 'Mina', 'Zané', 'Sali', 'Naya', 'Deli', 'Yara', 'Falé', 'Kora'],
];
const FAMILIES = ['Belen', 'Tesso', 'Kanda', 'Sore', 'Kuma', 'Bari', 'Diala', 'Meri', 'Koro', 'Luma', 'Sando'];
const REPLIES = new Set(['held', 'flee', 'work', 'eat', 'wait', 'dance', 'play', 'chat', 'pray', 'kneel', 'wave', 'sit']);

export function localOf({ people, named, id, sex, act, stage }) {
  if (people !== 'kambara' || named) return null;
  const given = NAMES[sex], first = given[id % given.length], family = FAMILIES[Math.floor(id / given.length) % FAMILIES.length];
  const line = REPLIES.has(act) ? act : '';
  const key = line === 'chat' ? stage : line;
  return { name: `${first} ${family}`, quote: key && `ui.kambara.${key}` };
}
