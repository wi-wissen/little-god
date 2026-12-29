<script>
import { scriptErrorText } from '../../i18n/index.js';
import Glyph from './Glyph.vue';
import { nameOf, rowName } from './worlds.js';

/** What the check has found. A tap flies there. */
export default {
  name: 'CheckList',
  components: { Glyph },
  props: { problems: { type: Array, required: true }, /** Neither story nor rival */ aimless: Boolean },
  emits: ['go', 'close'],
  computed: { sorted() { return [...this.problems].sort((a, b) => (a.level === b.level ? 0 : a.level === 'error' ? -1 : 1)); } },
  methods: { text({ code, params: p }) { if (p.script) { const { title, text } = scriptErrorText(p.script); return `${title} ${text}`; } if (p.row !== undefined) return this.$t(`editor.check.${code}`, { row: rowName(p.row), what: p.name ?? '', side: p.side ? this.$t(`story.side.${p.side}`) : '' }); const what = p.name ? nameOf(p.name) : p.relic ? this.$t(`editor.relic.${p.relic}`) : p.kind ? this.$t(`editor.kind.${p.kind}`) : ''; return this.$t(`editor.check.${code}`, { what, other: p.other ? nameOf(p.other) : '', n: p.n ?? 0 }); } },
};
</script>

<template>
  <section class="ed-checks panel" data-test="ed-checks" :aria-label="$t('editor.checks')">
    <header><h2>{{ $t('editor.checks') }}</h2><button class="square plain" :aria-label="$t('editor.close')" @click="$emit('close')"><Glyph name="close" /></button></header>
    <p v-if="!problems.length" class="note">{{ $t('editor.checks.fine') }}</p>
    <p v-if="aimless" class="note" data-test="ed-aimless">{{ $t('editor.checks.aimless') }}</p>
    <ul><li v-for="(p, i) in sorted" :key="i"><button :class="p.level" :data-test="`ed-problem-${p.code}`" @click="$emit('go', p)"><Glyph :name="p.level === 'error' ? 'error' : 'warn'" /><span><b>{{ $t(`editor.level.${p.level}`) }}</b> {{ text(p) }}</span></button></li></ul>
  </section>
</template>
