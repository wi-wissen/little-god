<script>
import { CREATURE } from '../../sim/data/creature.js';
import { COLOURS, PEOPLES, TEAMS, mineOf } from '../../net/options.js';
import Icon from '../art/Icon.vue';
import Beast from './Beast.vue';
import GodDot from './GodDot.vue';
import { TEAM_ICON } from './gods.js';

/** The own place in the lobby. Only choices, no text of anybody goes over the line. */
export default {
  name: 'MySeat',
  components: { Beast, GodDot, Icon },
  props: { seat: { type: Object, required: true }, seats: { type: Array, required: true }, /** People and creature belong to the world */ given: { type: Boolean, default: false } },
  emits: ['choose'],
  data: () => ({ peoples: PEOPLES, species: CREATURE.species, colours: COLOURS, teams: TEAMS + 1, icons: TEAM_ICON }),
  computed: { taken() { return new Set(this.seats.filter((s) => s.god !== this.seat.god && s.kind === 'human').map((s) => s.colour)); } },
  methods: { choose(o) { this.$emit('choose', { ...mineOf(this.seat), ...o }); } },
};
</script>

<template>
  <section class="my-seat" :aria-label="$t('net.mine')" data-test="my-seat">
    <h3>{{ $t('net.mine') }}</h3>
    <p v-if="given" class="note" data-test="seat-given">{{ $t('net.world.given', { people: $t(`net.people.${seat.people}`) }) }}</p>
    <div v-else class="pick peoples" role="group" :aria-label="$t('net.people')"><button v-for="p in peoples" :key="p" :aria-pressed="seat.people === p" :data-test="`people-${p}`" @click="choose({ people: p })">{{ $t(`net.people.${p}`) }}</button></div>
    <div class="pick colours" role="group" :aria-label="$t('net.colour')">
      <button v-for="n in colours" :key="n" :aria-pressed="seat.colour === n - 1" :disabled="taken.has(n - 1)" :aria-label="$t(`net.colour.${n - 1}`)" :title="$t(`net.colour.${n - 1}`)" :data-test="`colour-${n - 1}`" @click="choose({ colour: n - 1 })"><GodDot :seat="{ colour: n - 1 }" :sign="seat.colour === n - 1 ? 'check' : taken.has(n - 1) ? 'close' : ''" /></button>
    </div>
    <div v-if="!given" class="species" role="group" :aria-label="$t('net.creature')">
      <button v-for="s in species" :key="s" :aria-pressed="seat.species === s" :data-test="`species-${s}`" @click="choose({ species: s })"><Beast :who="s" /><span>{{ $t(`species.${s}`) }}</span></button>
    </div>
    <div class="pick teams" role="group" :aria-label="$t('net.team')"><button v-for="n in teams" :key="n" :aria-pressed="seat.team === n - 1" :data-test="`team-${n - 1}`" @click="choose({ team: n - 1 })"><Icon :name="icons[n - 1]" />{{ $t(`net.team.${n - 1}`) }}</button></div>
    <p class="note">{{ $t('net.team.text') }}</p>
  </section>
</template>
