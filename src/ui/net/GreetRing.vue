<script>
import { GREETINGS } from '../../net/protocol.js';
import Icon from '../art/Icon.vue';
import GreetSign from './GreetSign.vue';
import { keyed } from './focus.js';

/** Two bows around the thumb: [distance, angle in degrees above the right]. On a low screen net.css makes two short rows of them, so that the notes above stay free */
const PLACES = [[80, 14], [80, 74], [154, -4], [154, 27], [154, 58], [154, 89]], REST_MS = 1200;

/** Greetings instead of a chat: a round button in the corner of the left thumb and six signs around it. */
export default {
  name: 'GreetRing',
  components: { GreetSign, Icon },
  emits: ['greet'],
  data: () => ({ open: false, rest: false, signs: GREETINGS.map((key, i) => { const [r, a] = PLACES[i], w = (a * Math.PI) / 180; return { key, style: { '--x': `${Math.round(Math.cos(w) * r)}px`, '--y': `${Math.round(Math.sin(w) * r)}px` } }; }) }),
  mounted() { window.addEventListener('pointerdown', this.outside, true); window.addEventListener('keydown', this.key); },
  beforeUnmount() { window.removeEventListener('pointerdown', this.outside, true); window.removeEventListener('keydown', this.key); clearTimeout(this.timer); },
  methods: {
    send(key) { this.open = false; this.rest = true; this.timer = setTimeout(() => { this.rest = false; }, REST_MS); this.$emit('greet', key); if (keyed()) this.$refs.button.focus({ preventScroll: true }); },
    outside(e) { if (this.open && !this.$el.contains(e.target)) this.open = false; },
    key(e) { if (e.code === 'Escape' && this.open) { this.open = false; this.$refs.button.focus(); } },
  },
};
</script>

<template>
  <div class="greet-spot" :class="{ open }">
    <button ref="button" class="round panel" data-test="greet-open" :aria-expanded="open" :aria-label="$t('net.greet')" :aria-disabled="rest" @click="open = !open && !rest"><Icon v-if="open" name="close" /><GreetSign v-else of="wave" /></button>
    <div v-if="open" class="greet-ring" role="group" :aria-label="$t('net.greet')"><button v-for="s in signs" :key="s.key" class="panel" :style="s.style" :data-test="`greet-${s.key}`" @click="send(s.key)"><GreetSign :of="s.key" /><span>{{ $t(`net.greet.${s.key}`) }}</span></button></div>
  </div>
</template>
