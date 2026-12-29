<script>
import { voice } from '../../game/voice.js';
import Portrait from './Portrait.vue';
import { faceOf } from './people.js';
import { inShadow, toneOf } from './tones.js';

/** Portrait of whoever says a line, with the face that fits it. While it is there the world knows who speaks. */
export default {
  name: 'Speaker',
  components: { Portrait },
  props: { line: { type: Object, required: true }, land: { type: String, default: '' } },
  computed: {
    face() { return faceOf(this.line.who, this.land); },
    tone() { return toneOf(this.line.who, this.line.text); },
    dark() { return inShadow(this.line.who, this.land); },
  },
  watch: { line() { this.speak(); } },
  mounted() { this.speak(); },
  beforeUnmount() { voice.who = voice.tone = ''; },
  methods: { speak() { voice.who = this.line.who; voice.tone = this.tone; } },
};
</script>

<template><Portrait :who="face" :tone="tone" :dark="dark" /></template>
