<script>
import { NIGHT } from '../../game/timeWord.js';

let made = 0;
/** Centre 50, radius of the ring of the sky */
const R = 44.5, EDGE = 0.13;

/** The coin of the god: the line out of the face of the lion parts it into the blossom and the eye and wanders with the deeds; around it lies the sky, in which sun or moon is on its way. */
export default {
  name: 'Coin',
  props: { /** −100 … 100 */ align: { type: Number, required: true }, /** share of the day 0 … 1 */ phase: { type: Number, required: true } },
  data: () => ({ id: `coin${++made}` }),
  computed: {
    night() { return this.phase >= NIGHT; },
    /** Where the line stands at half height */
    x() { return 50 + this.align * 0.3; },
    line() { const { x } = this; return `M${x + 9} 0C${x + 8} 22 ${x + 12} 34 ${x} 47S${x - 10} 76 ${x - 7} 100`; },
    /** Sun and moon rise on the left and set on the right */
    spot() { const t = this.night ? (this.phase - NIGHT) / (1 - NIGHT) : this.phase / NIGHT, a = Math.PI * (1 - EDGE - t * (1 - 2 * EDGE)); return `translate(${(50 + R * Math.cos(a)).toFixed(1)} ${(50 - R * Math.sin(a)).toFixed(1)})`; },
    blossom() { return `translate(${Math.max(27, this.x / 2 + 8)} 52) scale(${this.align > 25 ? 1.35 : 1})`; },
    eye() { return `translate(${Math.min(75, (this.x + 92) / 2 + 2)} 52) scale(${this.align < -25 ? 1.25 : 0.86})`; },
    petals: () => [0, 72, 144, 216, 288],
  },
};
</script>

<template>
  <svg class="coin" :class="{ night }" viewBox="0 0 100 100" aria-hidden="true">
    <defs><clipPath :id="id"><circle cx="50" cy="50" r="37.5" /></clipPath></defs>
    <circle class="coin-rim" cx="50" cy="50" r="50" />
    <path class="coin-sky" d="M5.5 50A44.5 44.5 0 0 1 94.5 50" />
    <g :clip-path="`url(#${id})`">
      <path class="coin-good" d="M0 0h100v100H0z" /><path class="coin-evil" :d="`${line}H110V0Z`" /><path class="coin-line" :d="line" />
      <g v-if="align > -65" :transform="blossom"><circle v-for="r in petals" :key="r" cy="-7.3" r="5.7" :transform="`rotate(${r})`" fill="#fff" /><circle class="coin-good" r="4.6" /></g>
      <g v-if="align < 65" :transform="eye"><path class="coin-good" d="M-11-9Q2-17 13-10Q12 5 0 8Q-9 5-11-9Z" /><ellipse cx="2" cy="-3.5" rx="2.5" ry="7.5" fill="#14171b" /><path d="M-15-12Q0-25 17-15Q4-14-12-6Z" fill="#69727d" /></g>
    </g>
    <g :transform="spot"><circle class="coin-edge" r="8" /><circle class="coin-star" r="5.4" /></g>
  </svg>
</template>
