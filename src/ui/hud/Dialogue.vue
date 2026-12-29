<script>
import { nameKey } from '../art/tones.js';
import Speaker from '../art/Speaker.vue';
import { hides, seenAt } from '../clear.js';
import Words from './Words.vue';

/** So often it is looked whether the card hides what it is about (ms) */
const LOOK_MS = 250;
/** When the words change by themselves, a press this soon was meant for the old ones */
const SLIP_MS = 400;

export default {
  name: 'Dialogue',
  components: { Speaker, Words },
  props: { line: { type: Object, required: true }, land: { type: String, default: '' }, engine: { type: Object, default: null } },
  emits: ['next', 'skip', 'moved'],
  /** aside: at the other end of the picture, because the place it speaks of lies under its own */
  data: () => ({ aside: false }),
  watch: {
    aside() { this.$nextTick(() => this.$emit('moved')); },
    'line.id'() { if (!this.own) this.fresh = performance.now(); this.own = false; },
    'line.at': { handler() { this.$nextTick(this.look); }, deep: true },
  },
  created() { this.own = false; this.fresh = -Infinity; },
  mounted() { this.look(); this.timer = setInterval(this.look, LOOK_MS); },
  beforeUnmount() { clearInterval(this.timer); },
  methods: {
    nameKey,
    next() { if (performance.now() - this.fresh < SLIP_MS) return; this.own = true; this.$emit('next'); },
    /** Not while the picture is led somewhere, or the card would jump to and fro */
    look() {
      const { engine, line } = this, card = this.$refs.card;
      if (!card || !engine?.rig) return;
      if (!line.asks) { this.aside = false; return; }
      if (engine.input?.main || engine.input?.cam.size || engine.rig.flight || !card.offsetWidth) return;
      if (hides(card.getBoundingClientRect(), seenAt(engine, line.at))) this.aside = !this.aside;
    },
  },
};
</script>

<template>
  <section ref="card" class="dialogue panel" :class="[`by-${line.who}`, { asks: line.asks, aside }]" data-test="dialogue" :aria-label="$t(nameKey(line.who, land))">
    <Speaker :line="line" :land="land" />
    <div class="dialogue-text" aria-live="polite"><h2>{{ $t(nameKey(line.who, land)) }}</h2><Words :text="line.text" /></div>
    <div class="dialogue-buttons">
      <button v-if="line.skip || (line.talk && line.more)" class="plain talk-skip" data-test="scene-skip" @click="$emit('skip')">{{ $t('ui.scene.skip') }}</button>
      <button class="bronze" data-test="dialogue-next" @click="next">{{ $t(line.more ? 'ui.continue' : 'ui.understood') }}</button>
    </div>
  </section>
</template>
