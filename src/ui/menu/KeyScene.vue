<script>
import { enliven, markup, remembered } from '../../key/scene.js';
import { settings } from '../settings.js';
import '../../key/scene.css';

const base = import.meta.env?.BASE_URL ?? '';
/** The painting behind the start menu, shared with the website (src/key). */
export default {
  name: 'KeyScene',
  data: () => ({ html: markup({ base }), settings }),
  watch: { 'settings.calm'() { this.scene.dispose(); this.wake(this.scene.seam); } },
  mounted() { const at = remembered(); this.wake(settings.calm ? at : 0.98); this.scene.seam = at; /* the dark comes in from the right */ },
  beforeUnmount() { this.scene.dispose(); },
  methods: {
    wake(seam) { this.scene = enliven(this.$refs.root, { base, still: settings.calm, area: this.$el.parentElement, force: new URLSearchParams(location.search).get('key') === 'live', ...(seam === undefined ? {} : { seam }) }); },
    /** The larger half takes the whole picture, before the world of the game comes. */
    leave() { return this.scene.sweep(this.scene.seam < 0.5 ? -0.06 : 1.06); },
    back() { this.scene.seam = 0.5; },
  },
};
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- our own markup, no text of anybody -->
  <div ref="root" class="key" aria-hidden="true" v-html="html" />
</template>
