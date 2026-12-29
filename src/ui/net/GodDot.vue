<script>
import Icon from '../art/Icon.vue';
import { colourOf, markOf, TEAM_ICON } from './gods.js';

/** On a 32 × 32 grid; the disc cuts off the ends */
const SHAPES = {
  bars: 'M8.5-1V33M16-1V33M23.5-1V33',
  zigzag: 'M-2 21.5 4 10.5l6 11 6-11 6 11 6-11 6 11',
  dots: 'M7 11.5h0M16 11.5h0M25 11.5h0M11.5 20.5h0M20.5 20.5h0',
  sun: 'M11 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M3 13Q9 28 23 22M29 13Q23 28 9 22',
  steps: 'M-1 23h6v-6h6v-6h10v6h6v6h6',
};
/** Middle of the pattern and of the lines below it, by their number; the pattern gets smaller to make room */
const ROOM = [[1, 16], [0.8, 12.5, 24.5], [0.68, 10.5, 20, 26], [0.6, 9, 17, 22, 27]];

/** Colour of a god and the pattern of its people: nobody has to tell colours apart. The sign of its team or of its line stands at the edge, alone it fills the disc. */
export default {
  name: 'GodDot',
  components: { Icon },
  props: { seat: { type: Object, required: true }, sign: { type: String, default: '' }, /** All seats: two of one people differ */ among: { type: Array, default: () => [] } },
  computed: {
    colour() { return colourOf(this.seat); },
    icon() { return this.sign || (this.seat.team ? TEAM_ICON[this.seat.team] ?? 'flag' : ''); },
    mark() {
      const m = markOf(this.seat, this.among);
      if (!m) return null;
      const [k, y, ...lines] = ROOM[Math.min(m.lines, ROOM.length - 1)];
      return { ...m, d: SHAPES[m.pattern], at: `translate(0 ${y}) scale(1 ${k}) translate(0 -16)`, under: lines.map((v) => `M0 ${v}h32`).join('') };
    },
  },
};
</script>

<template>
  <span class="god-dot" :class="{ marked: mark }" :style="{ '--god': colour }" aria-hidden="true"><svg v-if="mark" class="mark" :class="mark.pattern" :data-mark="`${mark.pattern}-${mark.lines}`" viewBox="0 0 32 32"><path :d="mark.d" :transform="mark.at" /><path v-if="mark.under" class="under" :d="mark.under" /></svg><Icon v-if="icon" :name="icon" /></span>
</template>
