<script>
import Icon from '../art/Icon.vue';
import { vTip } from '../tip.js';

/** Bars 0 … 100, one per need. */
export default {
  name: 'Needs',
  components: { Icon },
  directives: { tip: vTip },
  props: { needs: { type: Object, required: true } },
};
</script>

<template>
  <ul class="needs">
    <li v-for="(v, k) in needs" :key="k" v-tip.tap="{ title: $t(`ui.need.${k}`), text: `${v} %` }" :class="{ low: v < 30 }" role="meter" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="v" :aria-label="$t(`ui.need.${k}`)">
      <span class="pillar"><i :style="{ height: `${v}%` }" /></span><Icon :name="`need_${k}`" /><b>{{ $t(`ui.need.${k}`) }}</b>
    </li>
  </ul>
</template>
