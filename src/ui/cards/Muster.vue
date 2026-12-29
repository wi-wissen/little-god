<script>
import { ARMS, ARMY } from '../../sim/data/army.js';
import Icon from '../art/Icon.vue';
import { full } from '../format.js';

/** Calling a platoon: size, costs, then the flag is set up in the world. */
export default {
  name: 'Muster',
  components: { Icon },
  props: { engine: { type: Object, required: true }, info: { type: Object, required: true } },
  data: () => ({ size: 20, least: ARMY.size[0], most: ARMY.size[1] }),
  computed: {
    engineCrew() { return this.info.arm === 'catapult'; },
    cost() { const n = this.engineCrew ? 1 : this.size, { cost } = ARMS[this.info.arm]; return ['wood', 'ore'].filter((r) => cost[r]).map((r) => ({ r, n: cost[r] * n })); },
    /** Why not now, '' = possible */
    code() { const { room, free, most } = this.info; return !room ? (this.engineCrew ? 'err.army.engine' : 'err.army.full') : !free ? 'err.army.people' : !most ? 'err.army.poor' : ''; },
    note() {
      if (this.code) return this.$t(this.code);
      const now = this.engineCrew ? this.info.free : Math.min(this.info.free, this.info.most), want = this.engineCrew ? ARMS.catapult.crew : this.size;
      return now < want ? this.$t('ui.army.later', { n: now }) : this.$t('ui.army.now');
    },
  },
  methods: { full, start() { if (!this.code) this.engine.tools.start('muster', { arm: this.info.arm, size: this.size, town: this.info.town }); } },
};
</script>

<template>
  <section class="muster" data-test="muster">
    <p class="lead">{{ $t(`arm.${info.arm}.desc`) }}</p>
    <label v-if="!engineCrew" class="lean"><span>{{ $t('army.size') }}<b class="num">{{ $t('army.men', { n: size }) }}</b></span><input v-model.number="size" type="range" :min="least" :max="most" step="5" data-test="muster-size"></label>
    <button class="bronze deed" data-test="muster-start" :aria-disabled="!!code" @click="start"><Icon name="flag" /><span><b>{{ $t('army.muster') }}</b><small class="muster-cost">{{ cost.map((c) => `${full(c.n)} ${$t(`ui.${c.r}`)}`).join(', ') }}</small></span></button>
    <p class="note" :class="{ lacking: code }">{{ note }}</p>
  </section>
</template>
