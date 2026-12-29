<script>
import { scriptErrorText } from '../../i18n/index.js';
import Glyph from './Glyph.vue';

/** A function of the story has failed in a world on trial: what, where, and the way to that line. The newest mistake comes first. */
export default {
  name: 'Stumble',
  components: { Glyph },
  props: { errors: { type: Array, required: true } },
  emits: ['go', 'close'],
  computed: {
    last() { return this.errors.at(-1); },
    said() { return scriptErrorText(this.last); },
  },
};
</script>

<template>
  <section class="panel ed-stumble" role="status" data-test="stumble">
    <header><Glyph name="error" /><h2>{{ $t('story.stumble') }}</h2><button class="square" :aria-label="$t('story.stumble.close')" data-test="stumble-close" @click="$emit('close')"><Glyph name="close" /></button></header>
    <p><b>{{ said.title }}</b> {{ said.text }}</p>
    <footer><button v-if="last.line" class="bronze" data-test="stumble-go" @click="$emit('go', last)">{{ $t('story.stumble.go', { line: last.line }) }}</button><span v-if="errors.length > 1" class="note">{{ $t('story.stumble.more', { n: errors.length - 1 }) }}</span></footer>
  </section>
</template>
