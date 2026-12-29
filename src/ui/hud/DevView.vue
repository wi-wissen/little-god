<script>
import { report } from '../../game/meter.js';

/** So often the numbers change (ms) */
const EVERY = 500;

/** Numbers for whoever works on the game, like the statistics of a video: what the frames cost and what machine it is. One press copies them. */
export default {
  name: 'DevView',
  props: { engine: { type: Object, required: true } },
  emits: ['close'],
  data: () => ({ rows: [], bars: '', copied: '' }),
  mounted() {
    const { meter } = this.engine;
    meter.open = true;
    this.move = (e) => { if (e.isTrusted && !meter.moved) meter.moved = e.timeStamp; };
    window.addEventListener('pointermove', this.move, { capture: true, passive: true });
    this.look(); this.timer = setInterval(this.look, EVERY);
  },
  beforeUnmount() { this.engine.meter.open = false; clearInterval(this.timer); window.removeEventListener('pointermove', this.move, true); },
  methods: {
    look() {
      this.rows = report(this.engine);
      // The last frames as a line, 50 ms at the top
      this.bars = this.engine.meter.list('frame').map((ms, i) => `${i ? 'L' : 'M'}${i} ${(50 - Math.min(50, ms)).toFixed(1)}`).join('');
    },
    async copy() {
      this.look();
      const text = ['Little God', ...this.rows.map(([k, v]) => `${this.$t(`dev.${k}`)}: ${v}`)].join('\n');
      try { await navigator.clipboard.writeText(text); this.copied = 'dev.copied'; } catch { this.copied = 'dev.failed'; }
      setTimeout(() => { this.copied = ''; }, 2500);
    },
  },
};
</script>

<template>
  <section class="dev-view" data-test="dev-view" :aria-label="$t('menu.dev')">
    <svg viewBox="0 0 240 50" preserveAspectRatio="none" aria-hidden="true"><path class="aim" d="M0 33.3H240" /><path :d="bars" /></svg>
    <div class="row"><button data-test="dev-copy" @click="copy">{{ $t(copied || 'dev.copy') }}</button><button data-test="dev-close" @click="$emit('close')">{{ $t('ui.close') }}</button></div>
    <dl><template v-for="[k, v] in rows" :key="k"><dt>{{ $t(`dev.${k}`) }}</dt><dd>{{ v }}</dd></template></dl>
  </section>
</template>
