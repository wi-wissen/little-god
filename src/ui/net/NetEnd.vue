<script>
import { full } from '../format.js';
import Icon from '../art/Icon.vue';
import Modal from '../menu/Modal.vue';
import GodDot from './GodDot.vue';
import { byGod, nameOf } from './gods.js';

const MINUTE = 600;

/** How the game has ended for everybody, and "once more". */
export default {
  name: 'NetEnd',
  components: { GodDot, Icon, Modal },
  props: { engine: { type: Object, required: true }, hud: { type: Object, required: true }, view: { type: Object, required: true } },
  emits: ['stay', 'again', 'quit'],
  computed: {
    state() { return this.view.state; },
    /** Teams, winners first; hud.tick: looked at anew as the world goes on */
    teams() {
      const { sim } = this.engine, { results = {}, out = [] } = sim.sys.rival ?? {}, by = new Map();
      if (this.hud.tick < 0) return [];
      for (const s of this.state.seats) {
        const team = sim.gods[s.god]?.team ?? `g${s.god}`, towns = [...sim.all('town')].filter((t) => t.god === s.god), ids = new Set(towns.map((t) => t.id));
        let people = 0;
        for (const p of sim.all('person')) if (ids.has(p.town)) people++;
        if (!by.has(team)) by.set(team, { team, sign: s.team, result: results[s.god] ?? '', gods: [] });
        by.get(team).gods.push({ god: s.god, s, me: s.god === this.state.god, name: nameOf(s), out: out.includes(s.god), towns: towns.length, people });
      }
      const rank = { won: 0, '': 1, lost: 2 };
      return [...by.values()].sort((a, b) => rank[a.result] - rank[b.result]);
    },
    together() { return this.teams.find((t) => t.gods.some((g) => g.me))?.gods.length > 1; },
    minutes() { return Math.max(1, Math.round(this.hud.tick / MINUTE)); },
    host() { const { invite } = this.view; return invite && byGod(this.state, invite.god); },
  },
  methods: { full, nameOf },
};
</script>

<template>
  <Modal :heading="$t(`net.end.${hud.over}`)" class="end net-end" :data-test="`net-${hud.over}`" @close="$emit('stay')">
    <p>{{ $t(`net.end.${hud.over}.${together ? 'team' : 'one'}`) }} {{ $t(minutes === 1 ? 'net.end.time.one' : 'net.end.time', { n: minutes }) }}</p>
    <ul class="results" data-test="results">
      <li v-for="t in teams" :key="t.team" :class="t.result">
        <h3><Icon v-if="t.result === 'won'" name="star" />{{ $t(`net.end.team.${t.result || 'open'}`) }}</h3>
        <p v-for="g in t.gods" :key="g.god"><GodDot :seat="g.s" :among="state.seats" /><span><b>{{ g.name }}{{ g.me ? ` (${$t('net.you')})` : '' }}</b><small>{{ g.out ? $t('net.end.out') : $t(g.towns === 1 ? 'net.end.holds.one' : 'net.end.holds', { towns: g.towns, people: full(g.people) }) }}</small></span></p>
      </li>
    </ul>
    <p v-if="host" data-test="end-invited">{{ $t('net.again.asked', { who: nameOf(host) }) }}</p>
    <p v-else-if="state.error" class="lacking" role="alert">{{ $t(`net.err.${state.error}`) }}</p>
    <button class="bronze" data-test="net-again" :disabled="view.asking" @click="$emit('again')">{{ $t(view.asking ? 'net.opening' : host ? 'net.again.join' : 'net.again') }}</button>
    <p v-if="!host" class="note">{{ $t('net.again.text') }}</p>
    <div class="row"><button data-test="end-stay" @click="$emit('stay')">{{ $t(hud.over === 'won' ? 'result.stay' : 'ui.lost.stay') }}</button><button data-test="end-quit" @click="$emit('quit')">{{ $t('menu.quit') }}</button></div>
  </Modal>
</template>
