<script>
import Icon from '../art/Icon.vue';
import Card from './Card.vue';

export default {
  name: 'WorldTreeCard',
  components: { Card, Icon },
  props: { engine: { type: Object, required: true }, info: { type: Object, required: true } },
  emits: ['close', 'pulling', 'offer'],
};
</script>

<template>
  <Card :heading="$t('wonder.worldtree')" :sub="$t('wonder.worldtree.life', info)" @close="$emit('close')">
    <template #icon><span class="medal"><Icon name="worldtree" /></span></template>
    <p class="lead">{{ $t('wonder.worldtree.help') }}</p>
  </Card>
</template>
