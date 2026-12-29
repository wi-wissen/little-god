// The weather of the simulation as the picture shows it: how covered the sky is, what falls, how wet or white the ground is, where the
// wind pushes. Alignment only tints it (dayTime.js). Written by sky.js once per frame, read by others through world.weather.

import { Color, Vector3 } from 'three';
import { clamp, lerp, ss } from '../kit/random.js';

/** Share of the sky that closes, veil of fog, and dimming of the lamps, at full strength */
const LOOK = {
  clear: { deck: 0, veil: 0 }, cloudy: { deck: 0.62, veil: 0.08 }, rain: { deck: 0.88, veil: 0.4 }, storm: { deck: 1, veil: 0.5 }, fog: { deck: 0.45, veil: 1 }, snow: { deck: 0.8, veil: 0.55 },
};
/** Seconds until the ground is soaked or white, and until that is gone */
const SOAK = 45, DRY = 90, COVER = 70, MELT = 60;
/** Lightning lights up the land once, softly, and fades within this time (s) */
const FLASH = 0.7;

const row = (...c) => Object.fromEntries(['lo', 'mid', 'hi', 'light', 'sky', 'cloud', 'shade'].map((k, i) => [k, new Color(`#${c[i]}`)]));
/** Under a closed sky by day: soft, a little warm, brighter than the moor of the evil side. At night the colours of the night only lose their stars. */
const DAY = row('c3cbcd', 'a2b0b9', '7b8c99', 'e9e9e6', 'bccad4', 'cdd2d3', '87929a');

export function createWeatherLook() {
  /** deck, rain, snow, veil, wet, white, dry: 0 … 1; wind: metres per second along x and z; drift: way of the clouds in metres; bolt: 0 … 1; bow: rainbow 0 … 1 */
  const w = { deck: 0, rain: 0, snow: 0, veil: 0, wet: 0, white: 0, dry: 0, bolt: 0, bow: 0, wind: new Vector3(), drift: new Vector3() };
  let first = true, left = 0;
  return {
    state: w,
    /** @param {any} s sim.weather @param {number} dt seconds */
    update(s, dt) {
      const k = s.strength / 1000, look = LOOK[s.kind], a = (s.wind.dir / 4096) * Math.PI * 2, v = s.wind.speed / 1000, ease = first ? 1 : 1 - Math.exp(-dt * 1.5);
      const to = (name, goal) => { w[name] += (goal - w[name]) * ease; };
      to('deck', look.deck * k); to('veil', look.veil * k); to('dry', s.kind === 'clear' ? ss(0.5, 1, k) : 0);
      to('rain', s.kind === 'rain' ? k * 0.85 : s.kind === 'storm' ? k : 0); to('snow', s.kind === 'snow' ? k : 0);
      w.wind.x += (Math.sin(a) * v - w.wind.x) * ease; w.wind.z += (Math.cos(a) * v - w.wind.z) * ease;
      w.drift.addScaledVector(w.wind, dt);
      const wet = clamp(w.rain * 1.6), white = clamp(w.snow * 1.8);
      w.wet = first ? wet : wet > w.wet ? Math.min(wet, w.wet + dt / SOAK) : Math.max(wet, w.wet - dt / DRY);
      w.white = first ? white : white > w.white ? Math.min(white, w.white + dt / COVER) : Math.max(white, w.white - dt / MELT);
      // After a shower: the ground still wet, the sky open again
      w.bow = ss(0.15, 0.6, w.wet) * (1 - ss(0.02, 0.3, w.rain)) * (1 - ss(0.25, 0.6, w.deck)) * (1 - w.snow);
      left = Math.max(0, left - dt); w.bolt = (left / FLASH) ** 2;
      first = false;
    },
    flash() { left = FLASH; },
    again() { first = true; left = 0; },
    /** Colours and lamps of a mood (dayTime.js) under this weather; evil skies are grey already. */
    tint(mood) {
      const k = Math.max(w.deck, w.veil * 0.85) * (1 - mood.evil) * (1 - mood.night) * 0.92;
      for (const n in DAY) mood[n].lerp(DAY[n], k);
      mood.lightI *= lerp(1, 0.3, w.deck * (1 - 0.75 * mood.evil));
      mood.hemiI *= lerp(1, 1.3, k) * (1 - 0.22 * w.rain * w.deck * (1 - 0.5 * mood.evil));
      mood.sunUp *= 1 - 0.95 * w.deck;
      if (w.dry) { mood.light.r *= 1 + 0.04 * w.dry; mood.light.b *= 1 - 0.1 * w.dry; }
      mood.hemiI *= 1 + 0.6 * w.bolt; mood.rain = Math.max(mood.rain * (1 - w.snow), w.rain);
    },
  };
}
