<script>
import { longPress } from '../../game/longPress.js';
import Icon from '../art/Icon.vue';
import Speaker from '../art/Speaker.vue';
import { nameKey } from '../art/tones.js';
import Words from './Words.vue';

/** Long press that skips the scene; taps that still belong to the game before it began are ignored for a moment (ms) */
const SKIP_MS = 700, EARLY_MS = 450;

/** Beginning or end of a land: only the world, two bars and a voice. Tap = next line, long press or button = skip all. */
export default {
  name: 'Scene',
  components: { Icon, Speaker, Words },
  props: { line: { type: Object, required: true }, land: { type: String, default: '' } },
  emits: ['next', 'skip'],
  data: () => ({ pressed: false }),
  created() { this.since = Date.now(); this.stop = null; this.skipped = false; },
  mounted() { window.addEventListener('keydown', this.key, true); this.$refs.next.focus({ preventScroll: true }); },
  beforeUnmount() { window.removeEventListener('keydown', this.key, true); this.stop?.(); },
  methods: {
    nameKey,
    down() { this.release(); this.skipped = false; this.pressed = true; this.stop = longPress(SKIP_MS, () => { this.skipped = true; this.release(); this.$emit('skip'); }); },
    release() { this.stop?.(); this.stop = null; this.pressed = false; },
    next() { this.release(); if (!this.skipped && Date.now() - this.since > EARLY_MS) this.$emit('next'); },
    key(e) {
      if (e.code === 'Escape') this.$emit('skip');
      else if (e.code === 'Space' || e.code === 'Enter') { if (e.target?.tagName === 'BUTTON') return; if (!e.repeat) this.$emit('next'); } else return;
      e.preventDefault(); e.stopImmediatePropagation();
    },
  },
};
</script>

<template>
  <section class="scene" role="dialog" :aria-label="$t('ui.scene')" data-test="scene" @pointerdown="down" @pointerup="release" @pointercancel="release" @contextmenu.prevent @click="next">
    <div class="scene-bar top"><button data-test="scene-skip" @pointerdown.stop @click.stop="$emit('skip')">{{ $t('ui.scene.skip') }}<Icon name="skip" /></button></div>
    <div class="scene-bar bottom" :class="[`by-${line.who}`, { pressed }]" data-test="dialogue">
      <Speaker :line="line" :land="land" />
      <div class="dialogue-text" aria-live="polite"><h2>{{ $t(nameKey(line.who, land)) }}</h2><Words :text="line.text" /></div>
      <button ref="next" class="square bronze" data-test="dialogue-next" :aria-label="$t('ui.continue')"><Icon name="right" /></button>
    </div>
  </section>
</template>
