<script>
import Icon from '../art/Icon.vue';
import Portrait from '../art/Portrait.vue';
import { faceOf } from '../art/people.js';
import { toneOf } from '../art/tones.js';
import Words from '../hud/Words.vue';

/** Taps that still belong to the picture before are ignored for a moment; without a staging the words come by themselves after a while (ms) */
const EARLY_MS = 450, ALONE_MS = 40_000;

/**
 * End of the story (docs/kampagne/land-8.md): good, evil or in between. The simulation speaks the lines, the world plays them
 * (src/render/ending); here are only the two bars, the words and what comes afterwards.
 */
export default {
  name: 'Ending',
  components: { Icon, Portrait, Words },
  /** ready: the staging has begun; before that the land shows its own closing picture */
  props: { way: { type: String, required: true }, line: { type: Object, default: null }, ready: { type: Boolean, default: false } },
  emits: ['next', 'skip', 'stay', 'quit'],
  data: () => ({ late: false }),
  computed: {
    open() { return this.ready || this.late; },
    tone() { return toneOf(this.line?.who, this.line?.text); },
    face() { const f = faceOf(this.line?.who ?? 'mira', 'lindra'); return f === 'mira7' && this.way === 'b' ? 'miraQueen' : f; },
  },
  watch: { open(on) { if (on) this.begin(); }, line() { this.focus(); } },
  created() { this.since = Infinity; },
  mounted() { this.timer = setTimeout(() => { this.late = true; }, ALONE_MS); window.addEventListener('keydown', this.key, true); if (this.open) this.begin(); },
  beforeUnmount() { clearTimeout(this.timer); window.removeEventListener('keydown', this.key, true); },
  methods: {
    begin() { this.since = Date.now(); this.focus(); },
    async focus() { await this.$nextTick(); if (this.open) this.$refs.next?.focus({ preventScroll: true }); },
    next() { if (this.line && Date.now() - this.since > EARLY_MS) this.$emit('next'); },
    /** Also while the picture is still being prepared: then the words are over and the last bar comes at once */
    skip() { this.late = true; this.$emit('skip'); },
    key(e) {
      if (!this.line) return;
      if (e.code === 'Escape') this.skip();
      else if (!this.open) return;
      else if (e.code === 'Space' || e.code === 'Enter') { if (e.target?.tagName === 'BUTTON') return; if (!e.repeat) this.next(); } else return;
      e.preventDefault(); e.stopImmediatePropagation();
    },
  },
};
</script>

<template>
  <section class="ending" :class="[`way-${way}`, { open }]" role="dialog" aria-modal="true" :aria-label="$t(`ui.ending.${way}`)" :data-test="`ending-${way}`" @keydown.stop @click="next">
    <div class="scene-bar top"><button v-if="line" data-test="ending-skip" @click.stop="skip">{{ $t('ui.scene.skip') }}<Icon name="skip" /></button></div>
    <div v-if="line" class="scene-bar bottom">
      <Portrait :who="face" :tone="tone" />
      <div class="dialogue-text" aria-live="polite"><h2>{{ $t(`who.${line.who}`) }}</h2><Words :text="line.text" /></div>
      <button ref="next" class="square bronze" data-test="ending-next" :aria-label="$t('ui.continue')" @click.stop="next"><Icon name="right" /></button>
    </div>
    <div v-else class="scene-bar bottom last">
      <h2>{{ $t(`ui.ending.${way}`) }}</h2>
      <div class="row"><button ref="next" class="bronze" data-test="ending-stay" @click.stop="$emit('stay')">{{ $t('ui.ending.stay') }}</button><button data-test="ending-quit" @click.stop="$emit('quit')">{{ $t('menu.quit') }}</button></div>
    </div>
  </section>
</template>
