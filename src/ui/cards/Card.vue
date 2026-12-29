<script>
import Icon from '../art/Icon.vue';

/** Frame of all cards: right side on wide pictures, sheet at the bottom of an upright phone. */
export default {
  name: 'Card',
  components: { Icon },
  props: { heading: { type: String, required: true }, sub: { type: String, default: '' } },
  emits: ['close'],
};
</script>

<template>
  <aside class="card panel" data-test="card" :aria-label="heading">
    <header>
      <slot name="icon" />
      <div><h2>{{ heading }}</h2><p v-if="sub">{{ sub }}</p></div>
      <button class="plain" data-test="card-close" :aria-label="$t('ui.close')" @click="$emit('close')"><Icon name="close" /></button>
    </header>
    <div class="card-body"><slot /></div>
  </aside>
</template>
