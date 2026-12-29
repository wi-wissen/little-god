<script>
import { commandNames } from '../../sim/scripting/api.js';
import Glyph from '../editor/Glyph.vue';
import { found, groupOf } from './help.js';
import { CODE_KEYS } from './keys.js';

/** All commands of a story with a word about each, a search over them, and a button that puts one into the script. */
export default {
  name: 'CommandHelp',
  components: { Glyph },
  emits: ['insert', 'close'],
  data: () => ({ names: commandNames('mission'), search: '', keys: CODE_KEYS }),
  computed: { groups() { const list = found(this.names, this.search, (k) => this.$t(k)), out = {}; for (const n of list) (out[groupOf(n)] ??= []).push(n); return Object.entries(out); } },
};
</script>

<template>
  <section class="ce-help" data-test="help" :aria-label="$t('code.help')">
    <header><Glyph name="search" /><input v-model="search" type="search" :placeholder="$t('code.search')" :aria-label="$t('code.search')" data-test="help-search"><button class="square plain" :aria-label="$t('editor.close')" @click="$emit('close')"><Glyph name="close" /></button></header>
    <div class="ce-found">
      <p v-if="!groups.length" class="note">{{ $t('code.nothing') }}</p>
      <template v-for="[g, list] in groups" :key="g"><h4>{{ $t(`code.group.${g}`) }}</h4>
        <div v-for="n in list" :key="n" class="ce-cmd" :data-test="`help-${n}`"><div><code>{{ $t(`cmd.mission.${n}.use`) }}</code><p>{{ $t(`cmd.mission.${n}`) }}</p></div><button :aria-label="$t('code.insertThis', { name: n })" @click="$emit('insert', n)">{{ $t('code.insert') }}</button></div></template>
      <template v-if="!search"><h4>{{ $t('code.keyboard') }}</h4><dl class="ce-caps"><template v-for="k in keys" :key="k.what"><dt>{{ k.cap }}</dt><dd>{{ $t(`code.do.${k.what}`) }}</dd></template></dl></template>
    </div>
  </section>
</template>
