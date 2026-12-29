<script>
import { defineAsyncComponent } from 'vue';
import Icon from '../art/Icon.vue';
import Picture from '../art/Picture.vue';
import { moodIcon } from '../art/icons.js';
import { costOf, full, textOr } from '../format.js';
import PullButton from '../hud/PullButton.vue';
import { vTip } from '../tip.js';
import { i18n } from '../../i18n/index.js';
import Card from './Card.vue';
import Needs from './Needs.vue';

export default {
  name: 'TownCard',
  components: { TownOwner: defineAsyncComponent(() => import('../net/index.js').then((m) => m.TownOwner)), Card, Icon, Needs, Picture, PullButton },
  directives: { tip: vTip },
  props: { engine: { type: Object, required: true }, info: { type: Object, required: true } },
  emits: ['close', 'pulling', 'offer'],
  computed: {
    /** Work in percent of the ordinary pace, security 0 … 100, births per day; missing ones are left out */
    values() {
      const { values: v } = this.info;
      return v ? [['work', 'hammer', `${v.work} %`], ['security', 'fight', String(v.security)], ['births', 'nursery', this.number(v.births)]].map(([id, icon, text]) => ({ id, icon, text, name: this.$t(`ui.value.${id}`), tip: { title: `${this.$t(`ui.value.${id}`)}: ${text}`, text: this.$t(`ui.value.${id}.text`) } })) : [];
    },
    name() {
      const g = this.owner >= 0 && this.info.name === 'home' && this.engine.sim.gods[this.owner];
      if (g) return this.$t('net.town', { who: this.$t('net.who', { people: this.$t(`net.people.${g.people}`), colour: this.$t(`net.colour.${g.colour}`) }) });
      return textOr(`town.${this.info.name}`, this.info.mine ? 'town.home' : 'town.other');
    },
    /** Town of another god in a game played together */
    owner() { const { engine, info } = this; return engine.net && !info.mine && info.god >= 0 ? info.god : -1; },
    ally() { const { sim, god } = this.engine; return this.owner >= 0 && sim.gods[god].team === sim.gods[this.owner].team; },
    mood() { return moodIcon(this.info.mood); },
  },
  methods: { costOf, full: (v) => full(v || 0), number: (v) => String(v).replace('.', i18n.lang === 'de' ? ',' : '.') },
};
</script>

<template>
  <Card :heading="name" :sub="$t(`ui.${mood}`)" @close="$emit('close')">
    <template #icon><span class="medal"><Icon name="centre" /></span></template>
    <PullButton v-if="info.wish && info.mine" v-tip="$t('ui.wish.text')" class="wish wide deed bronze" :engine="engine" :type="info.wish" data-test="town-wish" @pulling="$emit('pulling', $event)"><Picture :type="info.wish" :evil="engine.hud.god.alignment < -30" /><span><b>{{ $t('ui.build.do', { name: $t(`building.${info.wish}`) }) }}</b><small>{{ $t('ui.wished') }}, {{ costOf(info.wish) }}</small></span></PullButton>
    <p v-else-if="info.mine" class="lead">{{ $t('ui.wish.none') }}</p>
    <TownOwner v-if="owner >= 0" :engine="engine" :god="owner" />
    <template v-if="info.claim && !ally">
      <p class="lead">{{ $t(info.people ? 'ui.claim.text' : 'town.empty') }}</p>
      <div v-if="info.people" class="claim" data-test="claim">
        <p class="facts-row"><span>{{ $t('ui.claim.yours') }}</span><b class="num">{{ full(info.claim.impress) }}</b></p>
        <span class="bar"><i :style="{ width: `${Math.min(100, (info.claim.impress * 100) / Math.max(1, info.claim.threshold))}%` }" /></span>
        <p class="facts-row"><span>{{ $t('town.threshold') }}</span><b class="num">{{ full(info.claim.threshold) }}</b></p>
        <p v-for="k in ['favour', 'fear']" :key="k" class="feeling" :class="k"><span>{{ $t(`ui.${k}`) }}</span><span class="bar" role="meter" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="info.claim[k]" :aria-label="$t(`ui.${k}`)"><i :style="{ width: `${info.claim[k]}%` }" /></span><b class="num">{{ info.claim[k] }}</b></p>
        <p v-for="(v, k) in info.claim.awe" v-show="v" :key="k" class="facts-row note"><span>{{ $t(`ui.awe.${k}`) }}</span><span class="num">−{{ v }} %</span></p>
      </div>
    </template>
    <details v-else class="impress" data-test="impress">
      <summary><Icon name="star" />{{ $t('town.impress') }}<b class="num">{{ full(info.impress) }}</b></summary>
      <p v-for="(v, k) in info.parts" :key="k" class="facts-row"><span>{{ $t(`impress.${k}`) }}</span><span class="num" :class="{ lacking: v < 0 }">{{ full(v) }}</span></p>
    </details>
    <ul v-if="values.length" class="values" data-test="town-values"><li v-for="v in values" :key="v.id"><button v-tip.tap="v.tip" :data-test="`value-${v.id}`" :aria-label="v.tip.title"><Icon :name="v.icon" /><b class="num">{{ v.text }}</b><small>{{ v.name }}</small></button></li></ul>
    <Needs :needs="info.needs" />
    <ul class="facts">
      <li><Icon name="people" />{{ $t('ui.town.people', { adults: info.adults, children: info.children, old: info.old }) }}</li>
      <li :class="{ lacking: info.homeless }"><Icon name="bed" />{{ info.homeless ? $t('ui.homeless', { n: info.homeless }) : $t('ui.town.beds', { n: Math.max(0, info.beds - info.people) }) }}</li>
      <li v-if="info.mine"><Icon name="hammer" />{{ $t('ui.town.idle', { n: info.idle, sites: info.sites }) }}</li>
      <li :class="{ lacking: info.hungry }"><Icon name="food" />{{ full(info.food) }}<Icon name="wood" />{{ full(info.wood) }}<Icon name="ore" />{{ full(info.ore) }}</li>
    </ul>
  </Card>
</template>
