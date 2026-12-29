<script>
import Icon from '../art/Icon.vue';
import Picture from '../art/Picture.vue';
import { buildingName, full } from '../format.js';
import { DEEDS } from '../../sim/data/alignment.js';
import { SACRIFICE } from '../../sim/data/miracles.js';
import MiracleTiles from '../hud/MiracleTiles.vue';
import Card from './Card.vue';
import Muster from './Muster.vue';

export default {
  name: 'BuildingCard',
  components: { Card, Icon, MiracleTiles, Muster, Picture },
  props: { engine: { type: Object, required: true }, info: { type: Object, required: true } },
  emits: ['close', 'pulling', 'offer'],
  data: () => ({ sure: false }),
  watch: { 'info.id'() { this.sure = false; } },
  computed: {
    evil() { const { sim } = this.engine; return (sim.gods[sim.get(sim.get(this.info.id)?.town)?.god]?.alignment ?? 0) < -300; },
    name() { return buildingName(this.info.type); },
    sub() { const { site, hp } = this.info; return site ? this.$t('ui.site', { n: site.work }) : hp < 100 ? this.$t('ui.damaged', { n: hp }) : ''; },
    altar() { const { type, mine, site } = this.info; return type === 'altar' && mine && !site; },
    /** Values of a sacrifice, the least and the most a person gives; deeds are thousandths of a percentage point */
    victims() { const evil = (k) => (DEEDS[k] / -1000).toLocaleString(this.$i18n.lang); const ages = SACRIFICE.ages.map(([, n]) => n); return { young: full(Math.max(...ages)), old: full(Math.min(...ages)), animal: full(SACRIFICE.animal), evil: evil('sacrificed'), less: evil('sacrificedAnimal') }; },
    storey() { const { storeysMax, storeys, site, mine, hp } = this.info; return mine && storeysMax > 0 && !site && hp >= 100 && storeys < storeysMax; },
  },
  methods: {
    full,
    /** One sentence: how much faster or slower, and who makes it so */
    zeal({ sum, parts, limit }) { const list = parts.map((e) => `${buildingName(e.type)} ${e.n < 0 ? '−' : '+'}${Math.abs(e.n)} %`).join(', '), key = sum > 0 ? 'up' : sum < 0 ? 'down' : 'even'; return this.$t(`ui.zeal.${key}`, { n: Math.abs(sum), list }) + (limit ? ` ${this.$t(`ui.zeal.${sum > 0 ? 'most' : 'least'}`, { n: Math.abs(sum) })}` : ''); },
    demolish() { if (!this.sure) { this.sure = true; return; } this.engine.command('demolish', { target: this.info.id }); this.$emit('close'); },
  },
};
</script>

<template>
  <Card :heading="name" :sub="sub" @close="$emit('close')">
    <template #icon><span class="medal pictured"><Picture :type="info.type" :evil="evil" /></span></template>
    <Muster v-if="info.muster" :engine="engine" :info="info.muster" />
    <p v-else class="lead">{{ $t(`building.${info.type}.desc`) }}</p>
    <template v-if="altar">
      <div class="altar-miracles" role="group" :aria-label="$t('ui.miracles')" data-test="altar-miracles"><MiracleTiles :engine="engine" :hud="engine.hud" @offer="$emit('offer', $event)" @taken="$emit('close')" /></div>
      <p class="note" data-test="sacrifice">{{ $t('ui.sacrifice', victims) }}</p>
    </template>
    <div v-if="info.site" class="site">
      <div class="bar" role="meter" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="info.site.work" :aria-label="$t('ui.site', { n: info.site.work })"><i :style="{ width: `${info.site.work}%` }" /></div>
      <ul class="facts">
        <li v-if="info.site.needWood"><Icon name="wood" />{{ info.site.wood }}/{{ info.site.needWood }}</li>
        <li v-if="info.site.needOre"><Icon name="ore" />{{ info.site.ore }}/{{ info.site.needOre }}</li>
      </ul>
      <p v-if="info.mine" class="note">{{ $t('ui.site.note') }}</p>
    </div>
    <p v-if="info.scar && info.mine" class="note scar" data-test="scar"><Icon name="paw" />{{ $t('ui.scar') }}</p>
    <p v-if="info.zeal" class="note scar" data-test="zeal"><Icon :name="info.zeal.sum < 0 ? 'down' : 'up'" />{{ zeal(info.zeal) }}</p>
    <ul class="facts">
      <li v-if="info.workersMax || info.workers"><Icon :name="info.site ? 'hammer' : 'people'" />{{ $t(info.site ? 'ui.builders' : 'ui.workers', { n: info.workers, max: info.workersMax }) }}</li>
      <li v-if="info.beds && !info.site"><Icon name="bed" />{{ $t('ui.residents', { n: info.residents, beds: info.beds }) }}</li>
      <li v-if="info.ripe >= 0"><Icon name="food" />{{ $t(info.ripe >= 100 ? 'ui.ripe' : 'ui.ripening', { n: info.ripe }) }}</li>
      <li v-if="info.storeysMax" :class="{ lacking: info.storeys >= info.slumFrom }"><Icon name="highrise" />{{ $t(info.storeys >= info.slumFrom ? 'ui.slum' : 'ui.storeys', { n: info.storeys }) }}</li>
      <li v-if="info.impress"><Icon name="star" />{{ $t('ui.build.impress', { n: full(info.impress) }) }}</li>
      <li v-if="info.influence"><Icon name="influence" />{{ $t('ui.build.influence', { n: info.influence }) }}</li>
    </ul>
    <div v-if="info.mine" class="actions">
      <button v-if="storey" data-test="add-storey" @click="engine.command('addStorey', { target: info.id })"><Icon name="up" />{{ $t('ui.addStorey') }}</button>
      <button :class="{ danger: sure }" data-test="demolish" @click="demolish"><Icon name="demolish" />{{ $t(sure ? 'ui.demolish.sure' : 'ui.demolish') }}</button>
      <button v-if="sure" @click="sure = false">{{ $t('ui.cancel') }}</button>
    </div>
  </Card>
</template>
