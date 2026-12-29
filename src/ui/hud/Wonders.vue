<script>
import Icon from '../art/Icon.vue';
import { vTip } from '../tip.js';

/** One button per wonder of the player; the ring shows how far it is charged. */
export default {
  name: 'Wonders',
  components: { Icon },
  directives: { tip: vTip },
  props: { engine: { type: Object, required: true }, wonders: { type: Array, required: true } },
  methods: {
    tip(w) { return { title: this.$t(`wonder.${w.type}`), text: this.$t(`wonder.${w.type}.desc`), note: w.ready ? this.$t('wonder.ready') : this.$t('ui.wonder.charge', { n: w.share }) }; },
    use(w) { if (w.ready) this.engine.tools.start('wonder', { building: w.building, type: w.type }); },
  },
};
</script>

<template>
  <section class="wonders" :aria-label="$t('ui.wonders')" data-test="wonders">
    <button v-for="w in wonders" :key="w.building" v-tip="tip(w)" class="round wonder" :class="{ ready: w.ready }" :aria-disabled="!w.ready" :aria-label="`${tip(w).title}: ${tip(w).note}`" :data-test="`wonder-${w.type}`" @click="use(w)">
      <svg v-if="!w.ready" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" pathLength="100" /><circle class="full" cx="32" cy="32" r="29" pathLength="100" :stroke-dasharray="`${w.share} 100`" transform="rotate(-90 32 32)" /></svg>
      <Icon :name="w.type" /><b class="tag" aria-hidden="true">{{ $t(`ui.wonder.tag.${w.type}`) }}</b>
    </button>
  </section>
</template>
