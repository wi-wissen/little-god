<script>
import { CREATURE } from '../../sim/data/creature.js';
import { DEFAULT_PEOPLE as PEOPLE } from '../../sim/data/peoples.js';
import { MINDS } from '../../sim/data/rival.js';
import { COLOURS, PEOPLES, SIZES, TEAMS, villagesMost, WEALTH } from '../../net/options.js';
import { RULES } from '../../net/protocol.js';
import Icon from '../art/Icon.vue';
import GodDot from './GodDot.vue';
import OwnWorld from './OwnWorld.vue';
import { nameOf } from './gods.js';

/** Land and computer gods: the host chooses, everybody else sees it at once. */
export default {
  name: 'Land',
  components: { GodDot, Icon, OwnWorld },
  props: { state: { type: Object, required: true }, host: { type: Boolean, default: false }, table: { type: Object, required: true } },
  emits: ['choose'],
  data: () => ({ /** The host looks for a world of his own, none is taken yet */ looking: false, peoples: PEOPLES, sizes: SIZES, wealth: WEALTH, minds: Object.keys(MINDS), teams: TEAMS + 1 }),
  computed: {
    setup() { return this.state.setup; },
    own() { return !!this.setup.world || (this.host && this.looking); },
    most() { return villagesMost(this.state.seats.length); },
    villages() { return Math.min(this.most, this.setup.villages); },
    computers() { return this.state.seats.filter((s) => s.kind === 'computer'); },
    room() { return this.state.seats.length < RULES.seats; },
    /** For those who only watch */
    text() { const { size, resources } = this.setup, { villages } = this; return this.$t(villages === 1 ? 'net.land.text.one' : 'net.land.text', { size: this.$t(`net.size.${size}`), n: villages, wealth: this.$t(`net.wealth.${resources}`) }); },
  },
  methods: {
    nameOf,
    /** Back to the island: the world is put away, its settings are still there */
    island() { this.looking = false; if (this.setup.world) this.choose({ world: null }); },
    choose(o) { this.$emit('choose', { ...this.setup, ...o }); },
    /** The list as it is played: colours that were taken are already others */
    list() { return this.computers.map(({ people, species, colour, team, mind, skill }) => ({ people, species, colour, team, mind, skill })); },
    add() {
      const list = this.list(), taken = this.state.seats.map((s) => s.people), mind = this.minds.find((m) => PEOPLE[m] && !taken.includes(PEOPLE[m])) ?? this.minds[list.length % this.minds.length], used = this.state.seats.map((s) => s.colour), { species } = CREATURE;
      const colour = Array.from({ length: COLOURS }, (_, i) => i).find((c) => !used.includes(c)) ?? 0;
      this.choose({ computers: [...list, { people: PEOPLE[mind] ?? PEOPLES[0], species: species[(list.length + 2) % species.length], colour, team: 0, mind, skill: 1 }] });
    },
    change(i, o) { this.choose({ computers: this.list().map((c, k) => (k === i ? { ...c, ...o } : c)) }); },
    drop(i) { this.choose({ computers: this.list().filter((_, k) => k !== i) }); },
  },
};
</script>

<template>
  <section class="land" :aria-label="$t('net.land')" data-test="land">
    <h3>{{ $t('net.land') }}</h3>
    <div v-if="host" class="choice" role="group" :aria-label="$t('net.land')"><div><button :aria-pressed="!own" data-test="land-island" @click="island">{{ $t('net.world.island') }}</button><button :aria-pressed="own" data-test="land-own" @click="looking = true">{{ $t('net.world.own') }}</button></div></div>
    <OwnWorld v-if="own" :state="state" :host="host" :table="table" />
    <template v-else-if="host">
      <div class="choice" role="group" :aria-label="$t('menu.free.size')"><span>{{ $t('menu.free.size') }}</span><div><button v-for="(s, i) in sizes" :key="s" :aria-pressed="setup.size === i" :data-test="`size-${i}`" @click="choose({ size: i })">{{ $t(`menu.free.${s}`) }}</button></div></div>
      <div class="choice" role="group" :aria-label="$t('menu.free.resources')"><span>{{ $t('menu.free.resources') }}</span><div><button v-for="w in wealth" :key="w" :aria-pressed="setup.resources === w" :data-test="`wealth-${w}`" @click="choose({ resources: w })">{{ $t(`menu.free.${w}`) }}</button></div></div>
      <div class="choice steps" role="group" :aria-label="$t('menu.free.villages')"><span>{{ $t('menu.free.villages') }}</span><div><button :disabled="villages <= 0" :aria-label="$t('net.less')" data-test="villages-less" @click="choose({ villages: villages - 1 })">−</button><b class="num" data-test="villages" aria-live="polite">{{ villages }}</b><button :disabled="villages >= most" :aria-label="$t('net.more')" data-test="villages-more" @click="choose({ villages: villages + 1 })">+</button></div></div>
      <div v-for="(c, i) in computers" :key="i" class="computer" role="group" :aria-label="`${$t('net.computer')}: ${nameOf(c)}`">
        <GodDot :seat="c" :among="state.seats" /><b>{{ nameOf(c) }}</b>
        <button class="square" :aria-label="$t('net.computer.off')" :data-test="`computer-off-${i}`" @click="drop(i)"><Icon name="close" /></button>
        <select class="computer-people" :value="c.people" :aria-label="$t('net.people')" :data-test="`computer-people-${i}`" @change="change(i, { people: $event.target.value })"><option v-for="p in peoples" :key="p" :value="p">{{ $t(`net.people.${p}`) }}</option></select>
        <div class="three">
          <select :value="c.mind" :aria-label="$t('menu.free.mind')" :data-test="`computer-mind-${i}`" @change="change(i, { mind: $event.target.value })"><option v-for="m in minds" :key="m" :value="m">{{ $t(`menu.mind.${m}`) }}</option></select>
          <select :value="c.skill" :aria-label="$t('menu.free.skill')" :data-test="`computer-skill-${i}`" @change="change(i, { skill: Number($event.target.value) })"><option v-for="s in 3" :key="s" :value="s - 1">{{ $t(`menu.skill.${s - 1}`) }}</option></select>
          <select :value="c.team" :aria-label="$t('net.team')" :data-test="`computer-team-${i}`" @change="change(i, { team: Number($event.target.value) })"><option v-for="n in teams" :key="n" :value="n - 1">{{ $t(`net.team.short.${n - 1}`) }}</option></select>
        </div>
      </div>
      <button v-if="room" data-test="computer-add" @click="add">{{ $t('net.computer.add') }}</button>
    </template>
    <template v-else><p data-test="land-text">{{ text }}</p></template>
    <p v-if="!host" class="note">{{ $t('net.land.host') }}</p>
  </section>
</template>
