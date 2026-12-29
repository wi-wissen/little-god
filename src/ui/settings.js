// Settings of the player, kept in the browser. The language lives in i18n, the graphics level in render/quality.js.

import { reactive } from 'vue';
import { BRAND } from '../brand.js';
import { audio, channels } from '../audio/bus.js';
import { steering } from '../game/steering.js';
import { voice } from '../game/voice.js';
import { handLook, HAND_OPTIONS } from '../render/handLook.js';
import { flashes } from '../render/flashes.js';
import { storeTier, storedTier } from '../render/quality.js';

const read = (name) => { try { return globalThis.localStorage?.getItem(`${BRAND.storage}.${name}`); } catch { return null; } };
const write = (name, v) => { try { globalThis.localStorage?.setItem(`${BRAND.storage}.${name}`, String(v)); } catch { /* private mode */ } };
const system = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** quality: '' = automatic; calm: fewer effects and movements; volume: percent; type: size of the texts, percent; figures: the advisors hover beside the hand */
export const TYPE_SIZES = [100, 115, 130];
const number = (name, ok, other) => { const v = Number(read(name) ?? NaN); return ok(v) ? v : other; };
const contrast = () => globalThis.matchMedia?.('(prefers-contrast: more)').matches ?? false;
/** quiet: the interface steps back while one only watches (ui/quiet.js); who wants more contrast is asked first */
/** Percent of the usual speed of the camera; the ways round are switches */
export const PACES = { min: 40, max: 200, step: 10 }, CAMERA = ['move', 'turn', 'zoom'], BACK = ['backMove', 'backTurn', 'backTilt', 'backZoom'];
const camera = () => ({ ...Object.fromEntries(CAMERA.map((k) => [k, number(`camera.${k}`, (v) => v >= PACES.min && v <= PACES.max, 100)])), ...Object.fromEntries(BACK.map((k) => [k, read(`camera.${k}`) === '1'])) });
const levels = Object.fromEntries(channels.map(k => [k, number('volume.' + k, v => v >= 0 && v <= 100, 100)]));
const hand = Object.fromEntries(Object.entries(HAND_OPTIONS).map(([name, choices]) => {
  const saved = read(`hand.${name}`);
  return [name, choices.includes(saved) ? saved : choices[0]];
}));
export const settings = reactive({ hand, levels, camera: camera(), quiet: read('quiet') ? read('quiet') === '1' : !contrast(), quality: storedTier() ?? '', /** the view for developers */ dev: read('dev') === '1', figures: read('figures') !== '0', flashes: read('flashes') !== '0', calm: read('calm') ? read('calm') === '1' : system(), volume: number('volume', (v) => v >= 0 && v <= 100, 70), type: number('type', (v) => TYPE_SIZES.includes(v), 100) });

export function setHand(name, value) {
  if (!Object.hasOwn(HAND_OPTIONS, name) || !HAND_OPTIONS[name].includes(value)) return;
  handLook[name] = settings.hand[name] = value;
  write(`hand.${name}`, value);
}
export function setQuality(tier) { settings.quality = tier; storeTier(tier || null); }
export function setDev(on) { settings.dev = on; write('dev', on ? '1' : '0'); }
export function setCalm(on, engine) {
  settings.calm = on;
  write('calm', on ? '1' : '0');
  applyCalm(engine);
}
export function setQuiet(on) { settings.quiet = on; write('quiet', on ? '1' : '0'); }
export function setFigures(on) { settings.figures = on; write('figures', on ? '1' : '0'); apply(); }
/** Light that flashes over sky and land; little motion switches it off as well */
export function setFlashes(on) { settings.flashes = on; write('flashes', on ? '1' : '0'); apply(); }
export function setLevel(channel, value) {
  if (!channels.includes(channel)) return;
  settings.levels[channel] = Math.max(0, Math.min(100, Math.round(Number(value)) || 0));
  write('volume.' + channel, settings.levels[channel]);
  apply();
}
export function setVolume(v) { settings.volume = Math.max(0, Math.min(100, Math.round(Number(v)) || 0)); write('volume', settings.volume); apply(); }
/** @param {string} name one of CAMERA @param {any} v percent */
export function setPace(name, v) { settings.camera[name] = Math.max(PACES.min, Math.min(PACES.max, Math.round(Number(v)) || 100)); write(`camera.${name}`, settings.camera[name]); apply(); }
/** @param {string} name one of BACK */
export function setBack(name, on) { settings.camera[name] = on; write(`camera.${name}`, on ? '1' : '0'); apply(); }
export function setType(v) { settings.type = v; write('type', v); apply(); }
function apply() {
  Object.assign(handLook, settings.hand);
  voice.figures = settings.figures;
  for (const k of CAMERA) steering[k] = settings.camera[k] / 100;
  for (const k of BACK) steering[k] = settings.camera[k];
  flashes.on = settings.flashes && !settings.calm;
  audio.volume = settings.volume / 100;
  for (const k of channels) audio.levels[k] = settings.levels[k] / 100;
  audio.player?.settings();
  globalThis.document?.documentElement.style.setProperty('--type', String(settings.type / 100));
}
export function applyCalm(engine) {
  if (globalThis.document) document.documentElement.classList.toggle('calm', settings.calm);
  apply();
  if (engine) engine.rig.calm = { matches: settings.calm };
}
// The world editor moves over its land with the same camera and never asks for the rest
apply();
