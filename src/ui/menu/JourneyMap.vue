<script>
import { landName } from '../format.js';
import { JOURNEY } from '../journey.js';

/** Eight places from the beach to Lindra: x, y, size, outline of the coast as factors of the size */
const PLACES = [[38, 164, 17], [92, 142, 19], [58, 92, 21], [118, 58, 24], [186, 86, 21], [218, 142, 23], [284, 126, 21], [318, 58, 27]];
const COAST = [1, 0.82, 1.06, 0.9, 1.1, 0.8, 1, 0.92, 1.08];

/** The journey as a sea chart. Places that are won carry the colour and the sign of the way: sun, flame or both halves. */
export default {
  name: 'JourneyMap',
  props: { done: { type: Object, default: () => ({}) }, here: { type: String, default: '' }, next: { type: String, default: '' } },
  computed: {
    places() { return JOURNEY.map((id, i) => ({ id, n: i + 1, x: PLACES[i][0], y: PLACES[i][1], r: PLACES[i][2], way: this.done[id]?.way ?? '', coast: this.coast(i) })); },
    /** Dotted course, drawn through as far as the journey has come */
    legs() { return this.places.slice(1).map((p, i) => { const a = this.places[i], bend = i % 2 ? 14 : -14; return { id: p.id, sailed: !!a.way && (!!p.way || p.id === this.here || p.id === this.next), d: `M${a.x} ${a.y}Q${(a.x + p.x) / 2 + bend} ${(a.y + p.y) / 2 + bend} ${p.x} ${p.y}` }; }); },
    label() { return this.places.map((p) => `${p.n}. ${landName(p.id)}: ${this.$t(p.way ? `ui.journey.${p.way}` : p.id === this.next || p.id === this.here ? 'ui.journey.now' : 'ui.journey.open')}`).join(', '); },
  },
  methods: {
    coast(i) {
      const [x, y, r] = PLACES[i], n = COAST.length, at = (k) => { const a = (k * 2 * Math.PI) / n, s = r * COAST[(k + i * 2) % n]; return [x + Math.cos(a) * s * 1.2, y + Math.sin(a) * s * 0.8]; };
      let d = '';
      for (let k = 0; k < n; k++) { const p = at(k), q = at((k + 1) % n), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; d += k ? `Q${p.map((v) => v.toFixed(1)).join(' ')} ${m.map((v) => v.toFixed(1)).join(' ')}` : `M${m.map((v) => v.toFixed(1)).join(' ')}`; if (k === n - 1) { const f = at(0), g = at(1); d += `Q${f.map((v) => v.toFixed(1)).join(' ')} ${((f[0] + g[0]) / 2).toFixed(1)} ${((f[1] + g[1]) / 2).toFixed(1)}z`; } }
      return d;
    },
  },
};
</script>

<template>
  <svg class="journey" viewBox="0 0 360 192" role="img" :aria-label="label">
    <rect width="360" height="192" rx="6" fill="#24505f" />
    <path fill="none" stroke="#3d7382" stroke-width="1.5" stroke-linecap="round" d="M140 28q6-5 12 0t12 0M20 40q6-5 12 0t12 0M150 170q6-5 12 0t12 0M250 30q6-5 12 0t12 0M322 172q6-5 12 0t12 0M8 126q5-4 10 0t10 0M242 178q5-4 10 0t10 0" />
    <path v-for="l in legs" :key="l.id" :d="l.d" fill="none" :stroke="l.sailed ? '#f3e8d5' : '#7fa0a8'" :stroke-width="l.sailed ? 2.4 : 1.6" :stroke-dasharray="l.sailed ? '' : '2 5'" stroke-linecap="round" />
    <g v-for="p in places" :key="p.id" :class="['place', p.way && `way-${p.way}`, { next: p.id === next || p.id === here }]">
      <path class="coast" :d="p.coast" />
      <circle v-if="p.id === next || p.id === here" class="halo" :cx="p.x" :cy="p.y" r="14" />
      <circle class="seal" :cx="p.x" :cy="p.y" r="10" />
      <g v-if="p.way" class="sign" :transform="`translate(${p.x} ${p.y})`">
        <template v-if="p.way === 'g'"><circle r="3.2" /><path d="M0-7.500v2M0 5.500v2M-7.5 0h2M5.5 0h2M-5.3-5.300l1.4 1.400M3.9 3.900l1.4 1.400M5.3-5.300l-1.4 1.400M-3.9 3.900l-1.4 1.4" /></template>
        <path v-else-if="p.way === 'b'" class="solid" d="M0-7.500c1 3.5 4.5 5 4.5 9a4.5 4.5 0 0 1-9 0c0-2 1-3 2-4 .2 1.5.8 2 1.5 2C-.5-2.5-1.5-4.5 0-7.500z" />
        <template v-else><path class="solid" d="M0-6a6 6 0 0 1 0 12z" /><path d="M0-6a6 6 0 0 0 0 12" /></template>
      </g>
      <text v-else :x="p.x" :y="p.y + 4.2" text-anchor="middle">{{ p.n }}</text>
    </g>
  </svg>
</template>
