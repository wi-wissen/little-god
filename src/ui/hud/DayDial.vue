<script>
import Coin from './Coin.vue';
import { NIGHT, timeKey } from '../../game/timeWord.js';
import { nature, signed } from '../format.js';
import { vTip } from '../tip.js';

/** STEPS: parts of the day the clock can be set to */
const SPEEDS = [1, 2, 4], STEPS = 96;
/** How long a chosen time is shown before the simulation has to confirm it (ms) */
const WAIT_MS = 900;

/** The number changes the speed at once; the coin shows day, time and alignment and opens the panel with all of it. */
export default {
  name: 'DayDial',
  components: { Coin },
  directives: { tip: vTip },
  props: { engine: { type: Object, required: true }, hud: { type: Object, required: true } },
  data: () => ({ open: false, to: null, speeds: SPEEDS, last: STEPS - 1 }),
  mounted() { window.addEventListener('pointerdown', this.outside, true); window.addEventListener('keydown', this.key); },
  beforeUnmount() { window.removeEventListener('pointerdown', this.outside, true); window.removeEventListener('keydown', this.key); clearTimeout(this.timer); },
  computed: {
    night() { return this.hud.day.phase >= NIGHT; },
    label() { return this.$t(this.night ? 'ui.day.night' : 'ui.day', { n: this.hud.day.n }); },
    /** "böse, −62 %" */
    align() { const { alignment: a } = this.hud.god; return `${nature(a)}, ${signed(a)} %`; },
    /** Part of the day 0 … 95 on the slider */
    at() { return this.to ?? Math.round(this.hud.day.phase * STEPS); },
    time() { return this.$t(timeKey(this.at / STEPS)); },
  },
  methods: {
    /** In a shared game it is a wish: all have to agree */
    set(n) { const { engine } = this; if (engine.net) engine.net.speed(n); else engine.speed = this.hud.speed = n; },
    next() { this.set(SPEEDS[(SPEEDS.indexOf(this.hud.speed) + 1) % SPEEDS.length]); },
    /** Only when the slider is let go: every command turns the clock forward */
    turnTo(to) {
      this.to = to;
      this.engine.command('dayTime', { to });
      clearTimeout(this.timer);
      this.timer = setTimeout(() => { this.to = null; }, WAIT_MS);
    },
    outside(e) { if (this.open && !this.$el.contains(e.target)) this.open = false; },
    key(e) { if (e.code === 'Escape' && this.open) { this.open = false; this.$refs.dial.focus(); } },
  },
};
</script>

<template>
  <div class="day-spot">
    <button v-tip="$t('ui.speed.text', { n: hud.speed })" class="square panel speed" data-test="speed" :aria-label="$t('ui.speed', { n: hud.speed })" @click="next">{{ hud.speed }}×</button>
    <button ref="dial" v-tip="open ? null : { title: label, text: $t('ui.day.open') }" class="dial" data-test="day-dial" :aria-expanded="open" :aria-label="`${label}. ${$t('ui.align')}: ${align}. ${$t('ui.day.panel')}`" @click="open = !open">
      <Coin :align="hud.god.alignment" :phase="hud.day.phase" /><b class="tag num">{{ label }}</b>
    </button>
    <div v-if="open" class="day-panel panel" role="group" :aria-label="$t('ui.day.panel')" data-test="day-panel">
      <div class="speeds"><button v-for="n in speeds" :key="n" :aria-pressed="hud.speed === n" :aria-label="$t('ui.speed', { n })" :data-test="`speed-${n}`" @click="set(n)">{{ n }}×</button></div>
      <label v-if="hud.day.turn && !engine.net"><span>{{ $t('ui.time') }}<b>{{ time }}</b></span>
        <input type="range" min="0" :max="last" step="1" :value="at" :aria-valuetext="time" data-test="day-time" @input="to = Number($event.target.value)" @change="turnTo(Number($event.target.value))"></label>
      <div class="deeds" data-test="stat-alignment"><p>{{ $t('ui.align') }}<b class="num">{{ align }}</b></p>
        <div class="scale nature" role="meter" aria-valuemin="-100" aria-valuemax="100" :aria-valuenow="hud.god.alignment" :aria-label="`${$t('ui.align')}: ${align}`"><u :style="{ left: `${50 + hud.god.alignment / 2}%` }" /></div><small>{{ $t('ui.align.note') }}</small></div>
    </div>
  </div>
</template>
