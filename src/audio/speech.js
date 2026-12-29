// Recorded lines of the campaign: public/audio/speech/<language>/<line>.mp3. speech.json lists what has been recorded, so nothing is
// asked for in vain, and when every word begins: { [language]: { [line]: [start of each word …, end] } } in milliseconds.
import { audio } from './bus.js';

/** Seconds of quiet after a line before the next one of a scene follows */
const BREATH = .55;

/** Age of Mira in each land: her general calls are recorded for all of them */
const AGES = [9, 9, 11, 13, 15, 18, 21, 24, 27];

/** File of a line, or ''. A line that names the grip has one recording for each kind of input. @param {Record<string, Record<string, number[]>>} index @param {string} lang @param {any} line @param {string} kind 'mouse' or 'touch' @param {number} land number of the land, 0 outside the campaign */
export function recording(index, lang, line, kind = 'mouse', land = 0) {
  if (typeof line !== 'string') return '';
  const all = index[lang] ?? {};
  return [`${line}.${kind}`, `${line}.age${AGES[land] ?? 9}`, line].find((k) => Object.hasOwn(all, k)) ?? '';
}

/** Which word is being said at this moment, -1 for none. @param {number[]} times starts of the words and the end @param {number} ms */
export function wordAt(times, ms) {
  if (ms >= times.at(-1)) return -1;
  let i = -1;
  while (i + 2 < times.length && times[i + 1] <= ms) i++;
  return i;
}

export class Speech {
  /** @param {any} mix @param {{ index: Record<string, Record<string, number[]>>, lang: () => string, kind: () => string, land?: () => number }} words */
  constructor(mix, words) {
    this.mix = mix;
    this.words = words;
    this.el = new Audio();
    this.el.preload = 'auto';
    mix.ctx.createMediaElementSource(this.el).connect(mix.groups.dialogue);
    this.id = null;
    this.speaking = false;
    this.el.addEventListener('ended', () => { this.speaking = false; this.end = mix.ctx.currentTime; });
    this.el.addEventListener('error', () => { this.speaking = false; this.end = null; });
  }

  /** @param {{ id: any, text: any, scene?: string, asks?: boolean }|null} line what the card shows now @param {() => void} next */
  update(line, next) {
    if ((line?.id ?? null) !== this.id) {
      this.stop();
      this.id = line?.id ?? null;
      if (line && audio.levels.dialogue) this.say(line.text);
      return;
    }
    // Whoever reads along still turns the pages; a request stays until it is done
    if (line && !line.asks && this.end != null && this.mix.ctx.currentTime - this.end > BREATH) { this.end = null; next(); }
  }

  say(text) {
    const { index, lang, kind, land } = this.words, file = recording(index, lang(), text, kind(), land?.());
    if (!file) return;
    this.el.src = `${import.meta.env.BASE_URL}audio/speech/${lang()}/${file}.mp3`;
    this.speaking = true;
    this.text = text;
    this.times = index[lang()][file];
    this.el.play().catch(() => { this.speaking = false; });
  }

  /** Word of the line that is being said now, -1 when it is another line or silent. @param {any} text */
  word(text) { return this.speaking && this.text === text && !this.el.paused ? wordAt(this.times, this.el.currentTime * 1000) : -1; }

  stop() { this.el.pause(); this.speaking = false; this.end = null; }

  hold(on) {
    if (on === this.held) return;
    this.held = on;
    if (on) this.el.pause(); else if (this.speaking) this.el.play().catch(() => {});
  }

  close() { this.stop(); this.el.removeAttribute('src'); }
}
