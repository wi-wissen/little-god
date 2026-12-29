<script>
import { ARMS } from '../../sim/data/army.js';
import Icon from '../art/Icon.vue';
import Card from './Card.vue';

/** A platoon of somebody else. */
export default {
  name: 'PlatoonCard',
  components: { Card, Icon },
  props: { engine: { type: Object, required: true }, info: { type: Object, required: true } },
  emits: ['close', 'pulling', 'offer'],
  computed: { icon() { return ARMS[this.info.arm].from; } },
};
</script>

<template>
  <Card :heading="$t(`arm.${info.arm}`)" :sub="$t('ui.army.foreign')" @close="$emit('close')">
    <template #icon><span class="medal"><Icon :name="icon" /></span></template>
    <p class="lead">{{ $t(`arm.${info.arm}.desc`) }}</p>
    <ul class="facts">
      <li><Icon name="people" />{{ $t('army.men', { n: info.men }) }}</li>
      <li><Icon name="star" />{{ $t('army.level', { n: info.level }) }}</li>
      <li><Icon name="flag" />{{ $t(`army.order.${info.state}`) }}</li>
    </ul>
  </Card>
</template>
