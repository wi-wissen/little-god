<script>
import Icon from '../art/Icon.vue';
import Gift from './Gift.vue';
import GodDot from './GodDot.vue';
import { lineOf, nameOf } from './gods.js';

const SIGN = { slow: 'net_slow', away: 'net_away', gone: 'gear' };

/** Who plays along: a row of dots with the pattern of each people, and the list behind it with line, side and gifts. */
export default {
  name: 'Gods',
  components: { Gift, GodDot, Icon },
  props: { engine: { type: Object, required: true }, state: { type: Object, required: true } },
  data: () => ({ open: false, giving: -1 }),
  mounted() { window.addEventListener('pointerdown', this.outside, true); window.addEventListener('keydown', this.key); },
  beforeUnmount() { window.removeEventListener('pointerdown', this.outside, true); window.removeEventListener('keydown', this.key); },
  computed: {
    list() { return this.state.seats.map((s) => { const line = lineOf(this.state, s), me = s.god === this.state.god; return { ...s, s, me, line, sign: SIGN[line] ?? '', name: nameOf(s), side: me ? 'you' : this.allied(s) ? 'ally' : 'foe', text: this.$t(s.kind === 'computer' ? 'net.computer' : `net.line.${line}`, { ms: this.state.ping }) }; }); },
    label() { return `${this.$t('net.gods')}: ${this.list.map((s) => `${s.name}, ${this.$t(`net.side.${s.side}`)}, ${s.text}`).join('; ')}`; },
  },
  methods: {
    /** Without two sides the game gives everybody a team of his own: the world knows */
    allied(s) { const { gods } = this.engine.sim, a = gods[this.state.god]?.team; return a !== undefined && a === gods[s.god]?.team; },
    toggle() { this.open = !this.open; this.giving = -1; },
    outside(e) { if (this.open && !this.$el.contains(e.target)) this.toggle(); },
    key(e) { if (e.code === 'Escape' && this.open) { this.toggle(); this.$refs.button.focus(); } },
  },
};
</script>

<template>
  <section class="gods" :aria-label="$t('net.gods')">
    <button ref="button" class="panel gods-open" data-test="gods" :aria-expanded="open" :aria-label="label" @click="toggle"><span v-for="s in list" :key="s.god" class="god-chip" :class="[s.line, { me: s.me }]" :data-line="s.line"><GodDot :seat="s.s" :among="state.seats" :sign="s.sign" /></span></button>
    <div v-if="open" class="gods-panel panel" data-test="gods-panel">
      <ul>
        <li v-for="s in list" :key="s.god" :data-test="`god-${s.god}`">
          <GodDot :seat="s.s" :among="state.seats" :sign="s.sign" /><span><b>{{ s.name }}</b><small>{{ $t(`net.side.${s.side}`) }} · {{ s.text }}</small></span>
          <button v-if="s.side === 'ally'" class="square" :aria-expanded="giving === s.god" :aria-label="`${$t('net.give')}: ${s.name}`" :title="$t('net.give')" :data-test="`give-open-${s.god}`" @click="giving = giving === s.god ? -1 : s.god"><Icon name="net_gift" /></button>
          <Gift v-if="giving === s.god" :engine="engine" :to="s.god" />
        </li>
      </ul>
    </div>
  </section>
</template>
