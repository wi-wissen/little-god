<script>
import Icon from '../art/Icon.vue';
import { itemName } from '../shop.js';

/** A miracle lies in the hand: how to let it go, and a way to put it back. */
export default {
  name: 'Charge',
  components: { Icon },
  props: { engine: { type: Object, required: true }, miracle: { type: String, required: true } },
  computed: { name() { return itemName(this.miracle); } },
};
</script>

<template>
  <section class="toolbar panel charge" data-test="charge" :aria-label="name">
    <Icon class="charge-icon" :name="`m_${miracle}`" />
    <div class="tool-text"><h2>{{ name }}</h2><p role="status">{{ $t('ui.miracle.how') }}</p></div>
    <button class="square big-target" data-test="charge-cancel" :aria-label="$t('ui.miracle.back')" @click="engine.tools.putBack()"><Icon name="close" /></button>
  </section>
</template>
