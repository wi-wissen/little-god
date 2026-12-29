<script>
import Icon from '../art/Icon.vue';
import Picture from '../art/Picture.vue';
import PullButton from './PullButton.vue';
import Told from './Told.vue';
import { device } from '../words.js';
import { BUILDINGS } from '../../sim/data/buildings.js';
import { buildingName, costOf, full, short } from '../format.js';
import { priceFor } from '../shop.js';
import { vTip } from '../tip.js';
import { GROUPS, groupOf, stateOf } from './groups.js';

export default {
  name: 'BuildMenu',
  components: { Icon, Picture, PullButton, Told },
  directives: { tip: vTip },
  props: { engine: { type: Object, required: true }, hud: { type: Object, required: true } },
  emits: ['pulling', 'offer'],
  data: () => ({ group: 'home', groups: GROUPS, pulling: false, device, /** The card a finger has touched last */ touched: '' }),
  computed: {
    open() { return this.hud.menu === 'build'; },
    wish() { return this.hud.wish; },
    wishGroup() { return this.wish ? groupOf(this.wish) : ''; },
    current() { return this.groups.find((g) => g.id === this.group); },
    /** Fingers read in the sheet what a card is; at first about the wish or the first card */
    told() { const { items, touched } = this; return this.device.kind === 'touch' ? (items.find((i) => i.type === touched) ?? items.find((i) => i.wish) ?? items[0])?.tip : null; },
    items() {
      const { town, god } = this.hud;
      return (this.current.types ?? []).map((type) => {
        const b = BUILDINGS[type], tribute = priceFor(type), state = stateOf(type, god.unlocked), note = [];
        if (b.beds) note.push(this.$t('ui.build.beds', { n: b.beds }));
        if (b.impress) note.push(this.$t('ui.build.impress', { n: full(b.impress) }));
        if (b.influence) note.push(this.$t('ui.build.influence', { n: b.influence }));
        if (state === 'locked') note.push(this.$t('ui.build.locked', { n: full(tribute) }));
        if (b.line) note.push(this.$t('ui.build.wall'));
        return {
          type, state, name: buildingName(type), price: short(tribute), beds: b.beds ?? 0, wish: type === this.wish, tip: { title: buildingName(type), text: this.$t(`building.${type}.desc`), note: note.join(' · '), into: () => { this.touched = type; } },
          cost: ['wood', 'ore'].filter((r) => b[r]).map((r) => ({ r, n: short(b[r]), short: !!town && town[r] < b[r] })), free: !b.wood && !b.ore,
        };
      });
    },
  },
  methods: {
    costOf,
    toggle() {
      this.hud.menu = this.open ? '' : 'build';
      if (this.open) { this.hud.selected = 0; if (this.wishGroup) this.group = this.wishGroup; }
    },
    pull(on) { this.pulling = on; this.$emit('pulling', on); },
    buy(type) { if (this.hud.god.canUnlock && stateOf(type, this.hud.god.unlocked) === 'locked') this.$emit('offer', type); },
  },
};
</script>

<template>
  <section class="build" :class="{ open, pulling, away: (hud.tool && !pulling) || hud.god.miracle }" :aria-label="$t('ui.build')">
    <div v-if="open" class="build-sheet panel">
      <div class="tabs" role="tablist">
        <button v-for="g in groups" :key="g.id" v-tip="device.kind === 'touch' ? null : $t(`ui.group.${g.id}`)" role="tab" :aria-selected="g.id === group" :aria-label="$t(`ui.group.${g.id}`)" :class="{ wished: g.id === wishGroup }" :data-test="`group-${g.id}`" @click="group = g.id"><Icon :name="`g_${g.id}`" /><span class="tab-name">{{ $t(`ui.tab.${g.id}`) }}</span></button>
      </div>
      <h2>{{ $t(`ui.group.${group}`) }}</h2>
      <div class="tiles" role="tabpanel">
        <PullButton v-for="i in items" :key="i.type" v-tip="i.tip" in-row class="tile" :class="[i.state, { wished: i.wish }]" :engine="engine" :type="i.type" :locked="i.state !== 'free'" :for-sale="i.state === 'locked' && hud.god.canUnlock" :data-test="`build-${i.type}`" @pointerdown="touched = i.type" @pulling="pull" @refused="buy">
          <Picture :type="i.type" :evil="hud.god.alignment < -30" />
          <span class="tile-name">{{ i.name }}</span>
          <span v-if="i.state === 'locked'" class="cost"><Icon name="lock" />{{ i.price }}</span>
          <span v-else class="cost">
            <span v-for="c in i.cost" :key="c.r" :class="{ lacking: c.short }"><Icon :name="c.r" />{{ c.n }}</span>
            <span v-if="i.free">{{ $t('ui.free') }}</span>
            <span v-if="i.beds"><Icon name="bed" />{{ i.beds }}</span>
          </span>
          <span v-if="i.wish" class="flag tag"><Icon name="star" /><span>{{ $t('ui.wished') }}</span></span>
        </PullButton>
        <button v-for="n in current.tools ?? []" :key="n" v-tip="$t(`ui.tool.${n}.text`)" class="tile tool" :data-test="`tool-${n}`" @click="engine.tools.start(n)"><Icon :name="n" /><span class="tile-name">{{ $t(`ui.tool.${n}`) }}</span></button>
      </div>
      <Told :tip="told" />
    </div>
    <div class="build-row">
      <PullButton v-if="wish && !open" v-tip="{ title: $t('ui.wish'), text: $t('ui.wish.text') }" class="wish panel" :engine="engine" :type="wish" data-test="wish" @pulling="pull"><Picture :type="wish" :evil="hud.god.alignment < -30" /><span><small>{{ $t('ui.wish') }}</small><b>{{ $t(`building.${wish}`) }}</b><span class="wish-cost">{{ costOf(wish) }}</span></span></PullButton>
      <button class="gable" data-test="build-open" :aria-expanded="open" :aria-label="$t(open ? 'ui.close' : 'ui.build')" @click="toggle"><svg class="gable-body" viewBox="0 0 88 88" aria-hidden="true"><path d="M39.5 1.6Q44-1.2 48.5 1.6L82.5 23.5Q88 27 88 33.5V76Q88 88 76 88H12Q0 88 0 76V33.5Q0 27 5.5 23.5Z" /></svg><Icon :name="open ? 'close' : 'hammer'" /><b v-if="!open" class="tag">{{ $t('ui.build') }}</b></button>
    </div>
  </section>
</template>
