<script>
import Icon from '../art/Icon.vue';
import { full, textOr } from '../format.js';
import Card from './Card.vue';

export default {
  name: 'GroupCard',
  components: { Card, Icon },
  props: { engine: { type: Object, required: true }, info: { type: Object, required: true } },
  emits: ['close', 'pulling', 'offer'],
  computed: { from() { return textOr(`town.${this.info.from}`, 'town.other'); } },
  methods: { full, answer(type) { this.engine.command(type, { target: this.info.id }); this.$emit('close'); } },
};
</script>

<template>
  <Card :heading="$t('ui.flag', { n: info.count })" :sub="$t('ui.flag.from', { name: from })" @close="$emit('close')">
    <template #icon><span class="medal"><Icon name="flag" /></span></template>
    <p class="lead">{{ $t(info.mine ? 'ui.flag.text' : 'ui.flag.other') }}</p>
    <template v-if="info.mine">
      <ul class="facts"><li :class="{ lacking: info.free < info.count }"><Icon name="bed" />{{ $t('ui.town.beds', { n: info.free }) }}</li>
        <li v-if="info.goods?.length" data-test="group-goods">{{ $t('group.goods') }}<template v-for="[res, n] in info.goods" :key="res"><Icon :name="res" />{{ full(n) }}</template></li></ul>
      <div class="actions">
        <button class="bronze" data-test="group-accept" @click="answer('accept')"><Icon name="check" />{{ $t('group.accept') }}</button>
        <button data-test="group-decline" @click="answer('decline')"><Icon name="close" />{{ $t('group.decline') }}</button>
      </div>
      <p class="note">{{ $t('ui.flag.drag') }}</p>
    </template>
  </Card>
</template>
