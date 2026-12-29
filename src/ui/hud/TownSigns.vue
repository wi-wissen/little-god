<script>
import Icon from '../art/Icon.vue';
import { textOr } from '../format.js';
import { SIGN_ICON, townSigns } from '../townSigns.js';

/** Ticks between two looks at the towns */
const EVERY = 5;

/** One sign per town at the edge of the screen; a tap flies there. */
export default {
  name: 'TownSigns',
  components: { Icon },
  props: { engine: { type: Object, required: true }, hud: { type: Object, required: true } },
  emits: ['go'],
  data: () => ({ signs: [] }),
  watch: { 'hud.tick': { immediate: true, handler(tick) { if (this.seen === undefined || Math.abs(tick - this.seen) >= EVERY) this.look(tick); } } },
  methods: {
    look(tick) {
      const { sim, god, world } = this.engine, next = townSigns(sim, god, world?.townNews);
      this.seen = tick;
      if (JSON.stringify(next) !== JSON.stringify(this.signs)) this.signs = next;
    },
    named: (s) => textOr(`town.${s.name}`, s.state === 'taken' ? 'town.other' : 'town.home'),
    icon: (s) => SIGN_ICON[s.state],
    go(s) {
      this.$emit('go', { x: s.x, z: s.z });
      if (s.state === 'taken') { this.engine.world?.townNews?.delete(s.id); this.look(this.hud.tick); }
    },
  },
};
</script>

<template>
  <ul v-if="signs.length" class="town-signs" :aria-label="$t('ui.towns')" data-test="town-signs">
    <li v-for="s in signs" :key="s.id">
      <button class="round" :class="s.state" :data-test="`town-${s.id}`" :data-state="s.state" :aria-label="`${named(s)}: ${$t(`ui.town.${s.state}`)}`" :title="`${named(s)}: ${$t(`ui.town.${s.state}`)}`" @click="go(s)">
        <Icon :name="icon(s)" /><b class="tag" aria-hidden="true">{{ named(s) }}</b><i v-if="s.state !== 'calm'" aria-hidden="true">{{ ['food', 'wood', 'ore'].includes(s.state) ? '–' : '!' }}</i>
      </button>
    </li>
  </ul>
</template>
