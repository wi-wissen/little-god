<script>
import Face from '../art/Face.vue';
import { textOr } from '../format.js';
import Icon from '../art/Icon.vue';
import { roleColour } from '../../render/signs/tones.js';

/** The creature's face, always at hand, with what goes through its head. */
export default {
  name: 'CreatureButton',
  components: { Face, Icon },
  props: { creature: { type: Object, required: true } },
  emits: ['open'],
  computed: {
    /** The colour of its blanket */
    tone() { return roleColour(this.creature.role, this.creature.align < -20 ? 1 : 0); },
    thought() { const { thought: k } = this.creature; return k ? textOr(`thought.${k}`, `deed.${k}`) : ''; },
    name() { return this.creature.name || this.$t(`species.${this.creature.species}`); },
    low() { return Math.min(this.creature.needs.food, this.creature.needs.rest) < 20; },
  },
};
</script>

<template>
  <div class="creature-spot">
    <button class="round creature-button" :class="{ low }" data-test="creature-open" :aria-label="$t('ui.creature')" @click="$emit('open')"><Face :species="creature.species" :align="creature.align" /><b class="tag">{{ name }}</b><i v-if="low" class="alarm" aria-hidden="true">!</i></button>
    <Icon v-if="creature.role" :name="creature.role" class="role-sign on-button" :style="{ '--role': tone }" data-test="role-sign" />
    <Transition name="fade"><p v-if="thought" :key="thought" class="thought" role="status">{{ thought }}</p></Transition>
  </div>
</template>
