<script>
import { enliven, markup } from '../../key/scene.js';
import { settings } from '../settings.js';
import '../../key/scene.css';

const base = import.meta.env?.BASE_URL ?? '';
/** The picture behind the start menu (src/key). */
export default {
  name: 'KeyScene',
  data: () => ({ html: markup({ base }), settings }),
  watch: { 'settings.calm'() { this.scene.dispose(); this.wake(); } },
  mounted() { this.wake(); },
  beforeUnmount() { this.scene.dispose(); },
  methods: { wake() { this.scene = enliven(this.$refs.root, { base, still: settings.calm, area: this.$el.parentElement, force: new URLSearchParams(location.search).get('key') === 'live' }); } },
};
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- our own markup, no text of anybody -->
  <div ref="root" class="key" aria-hidden="true" v-html="html" />
</template>
