<script>
import Icon from '../art/Icon.vue';
import RotateRing from './RotateRing.vue';
import { buildingName, costOf, full } from '../format.js';
import { drawnSize } from '../../sim/data/buildings.js';
import { capText } from '../capText.js';
import { vTip } from '../tip.js';

export default {
  name: 'ToolBar',
  components: { Icon, RotateRing },
  directives: { tip: vTip },
  props: { engine: { type: Object, required: true }, info: { type: Object, required: true } },
  methods: { full },
  computed: {
    /** What the building brings by itself and by its place */
    parts() { return this.info.impress?.parts ?? null; },
    /** Yield of a field here in percent of an ordinary one */
    harvest() { const { type, yield: y } = this.info; return type === 'field' && Number.isFinite(y) ? Math.round(y / 10) : null; },
    /** What gets better (+) and what gets worse (−) around the outline */
    around() { const a = this.info.name === 'build' && this.info.placed ? this.info.around : null; return ['worksUp', 'worksDown', 'homesUp', 'homesDown'].filter((k) => a?.[k]).map((k) => ({ k, n: a[k], good: k.endsWith('Up') })); },
    title() { const { name, type } = this.info; return name === 'muster' ? this.$t(`arm.${type}`) + (type === 'catapult' ? '' : ` · ${this.$t('army.men', { n: this.info.size })}`) : name === 'wonder' ? this.$t(`wonder.${type}`) : name === 'build' || name === 'wall' ? buildingName(type) : this.$t(`ui.tool.${name}`); },
    text() {
      const { name, type, code, touch, target } = this.info;
      if (code) return this.$t(code);
      if (name === 'demolish' && target) return this.$t('ui.tool.demolish.sure', { name: buildingName(type) });
      if (name === 'build') return this.$t(`ui.tool.${drawnSize(type) ? 'field' : 'build'}.${touch ? 'touch' : 'mouse'}`, { left: capText('turnLeft'), right: capText('turnRight') });
      if (name === 'muster') return this.$t(`ui.tool.muster.${type === 'catapult' ? 'engine' : 'text'}`);
      if (name === 'wonder') return this.$t(`ui.tool.wonder.${['earthquake', 'hailstorm'].includes(type) ? 'run' : 'text'}`);
      return this.$t(`ui.tool.${name}.text`);
    },
    /** What the main button does, and what that costs */
    deed() { const { name, type } = this.info; return name === 'build' ? this.$t('ui.build.do', { name: buildingName(type) }) : this.$t(name === 'demolish' ? 'ui.demolish' : name === 'wonder' ? 'ui.wonder.go' : name === 'muster' ? 'army.muster' : 'ui.build'); },
    cost() { const { name, type } = this.info; return name === 'build' && type !== 'field' ? costOf(type) : ''; },
    ready() { return this.info.confirm && !this.info.code && this.info.placed; },
  },
};
</script>

<template>
  <section class="toolbar panel" data-test="toolbar" :aria-label="title">
    <div class="tool-text"><h2>{{ title }}<span v-if="parts" class="gain num" data-test="gain" :aria-label="$t('ui.gain.parts', { base: full(parts.base), place: full(parts.place) })"><Icon name="star" />{{ full(parts.base) }}<b :class="{ lacking: parts.place < 0 }">{{ parts.place < 0 ? '−' : '+' }} {{ full(Math.abs(parts.place)) }}</b></span><span v-else-if="info.impress" class="gain num" data-test="gain" :aria-label="$t('ui.gain', { now: full(info.impress.now), add: info.impress.add })"><Icon name="star" />{{ full(info.impress.now) }}<b :class="{ lacking: info.impress.add < 0 }">{{ info.impress.add < 0 ? '−' : '+' }}{{ full(Math.abs(info.impress.add)) }}</b></span><span v-if="harvest !== null" class="gain num" data-test="field-yield" :aria-label="$t('ui.yield', { n: harvest })"><Icon name="food" /><b :class="{ lacking: harvest < 100 }">{{ harvest }} %</b><Icon v-if="harvest !== 100" class="trend" :name="harvest < 100 ? 'down' : 'up'" /></span></h2><p :class="{ lacking: info.code }" role="status">{{ text }}</p><p v-if="around.length" class="tool-around" data-test="around"><span v-for="e in around" :key="e.k"><b :class="{ lacking: !e.good }" aria-hidden="true">{{ e.good ? '+' : '−' }}</b>{{ $t(`ui.around.${e.k}`, { n: e.n }) }}</span></p></div>
    <div class="tool-buttons">
      <template v-if="info.turn">
        <button v-tip="$t('ui.turn.left')" class="square" data-test="tool-left" :aria-label="$t('ui.turn.left')" @click="engine.tools.turn(256)"><Icon name="turnLeft" /></button>
        <RotateRing :engine="engine" :rot="info.rot" :view="info.view" />
        <button v-tip="$t('ui.turn.right')" class="square" data-test="tool-right" :aria-label="$t('ui.turn.right')" @click="engine.tools.turn(-256)"><Icon name="turnRight" /></button>
        <button v-if="info.name !== 'wonder'" v-tip="$t('ui.keep.text')" class="square" data-test="tool-keep" :aria-pressed="info.keep" :aria-label="$t('ui.keep')" @click="engine.tools.toggleKeep()"><Icon name="repeat" /></button>
      </template>
      <button class="square big-target" data-test="tool-cancel" :aria-label="$t('ui.cancel')" @click="engine.tools.stop()"><Icon name="close" /></button>
      <button v-if="info.confirm" class="tool-go bronze" data-test="tool-confirm" :aria-disabled="!ready" @click="engine.tools.confirm()">{{ deed }}<small v-if="cost">{{ cost }}</small></button>
    </div>
  </section>
</template>
