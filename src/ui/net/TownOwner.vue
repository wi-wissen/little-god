<script>
import Gift from './Gift.vue';
import GodDot from './GodDot.vue';
import { nameOf } from './gods.js';

/** On the card of a town in a game played together: whose it is, and gifts for allies. */
export default {
  name: 'TownOwner',
  components: { Gift, GodDot },
  props: { engine: { type: Object, required: true }, god: { type: Number, required: true } },
  computed: {
    seat() { const g = this.engine.sim.gods[this.god]; return { god: this.god, people: g.people, colour: g.colour, team: 0 }; },
    ally() { const { sim, god } = this.engine; return this.god !== god && sim.gods[god].team === sim.gods[this.god].team; },
    name() { return nameOf(this.seat); },
  },
};
</script>

<template>
  <div class="town-owner" data-test="town-owner">
    <p><GodDot :seat="seat" :among="engine.sim.gods" /><span><b>{{ name }}</b><small>{{ $t(ally ? 'net.side.ally' : 'net.side.foe') }}</small></span></p>
    <Gift v-if="ally" :engine="engine" :to="god" />
  </div>
</template>
