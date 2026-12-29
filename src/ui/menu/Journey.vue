<script>
import Icon from '../art/Icon.vue';
import { landName } from '../format.js';
import { JOURNEY } from '../journey.js';
import JourneyMap from './JourneyMap.vue';
import Modal from './Modal.vue';

/** The lands that are won, to be played once more as they were begun. */
export default {
  name: 'Journey',
  components: { Icon, JourneyMap, Modal },
  props: { journey: { type: Object, required: true } },
  emits: ['close', 'again'],
  computed: { won() { return JOURNEY.filter((id) => this.journey[id]).map((id) => ({ id, way: this.journey[id].way })); } },
  methods: { landName },
};
</script>

<template>
  <Modal :heading="$t('menu.journey')" data-test="journey" @close="$emit('close')">
    <JourneyMap :done="journey" />
    <p>{{ $t('menu.journey.text') }}</p>
    <button v-for="l in won" :key="l.id" class="wide-row" :data-test="`again-${l.id}`" @click="$emit('again', l.id)"><span>{{ landName(l.id) }}</span><small>{{ $t(`ui.journey.${l.way}`) }}</small><Icon name="repeat" /></button>
    <button class="bronze" data-test="journey-close" @click="$emit('close')">{{ $t('menu.done') }}</button>
  </Modal>
</template>
