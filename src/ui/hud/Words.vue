<script>
import { audio } from '../../audio/bus.js';
import { spoken } from '../words.js';

/** Text of a line; while it is spoken, the word that is being said stands out. Without a recording it is plain text. */
export default {
  name: 'Words',
  props: { text: { type: [String, Object], required: true } },
  data: () => ({ at: -1 }),
  computed: {
    /** The words with the spaces between them, so that the text stays what it was */
    parts() { return spoken(this.text).split(/(\s+)/); },
  },
  mounted() { const look = () => { this.at = audio.player?.speech?.word(this.text) ?? -1; this.frame = requestAnimationFrame(look); }; look(); },
  beforeUnmount() { cancelAnimationFrame(this.frame); },
};
</script>

<template>
  <p><template v-for="(w, i) in parts" :key="i"><span v-if="i % 2 === 0" :class="{ said: at * 2 === i }">{{ w }}</span><template v-else>{{ w }}</template></template></p>
</template>

<style scoped>
/* Colour alone would not do for everybody, and nothing may move while one reads */
span { border-radius: 4px; }
.said { background: #f0b94b; color: #2b2622; box-shadow: 0 0 0 2px #f0b94b; }
</style>
