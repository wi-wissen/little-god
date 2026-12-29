<script>
import Icon from '../art/Icon.vue';
import { full, short } from '../format.js';
import { vTip } from '../tip.js';

/** What the hand carries, and its bought abilities: take several things at once (stays on), push things about (a tool). */
export default {
  name: 'HandBar',
  components: { Icon },
  directives: { tip: vTip },
  props: { engine: { type: Object, required: true }, hud: { type: Object, required: true } },
  computed: {
    load() { const { res, amount, max } = this.hud.god.load; return res ? { res, text: short(amount), tip: { title: this.$t('ui.load', { n: full(amount), res: this.$t(`ui.${res}`) }), text: this.$t('ui.load.max', { n: full(max) }), note: this.$t('ui.load.how') } } : null; },
  },
  methods: { tip(k) { return { title: this.$t(`ui.ability.hand.${k}`), text: this.$t(`ui.ability.hand.${k}.desc`) }; } },
};
</script>

<template>
  <section class="hand-modes" :class="{ beside: hud.wonders.length }" :aria-label="$t('ui.hand')">
    <button v-if="load" v-tip.tap="load.tip" class="load panel" data-test="hand-load" :aria-label="load.tip.title"><Icon :name="load.res" /><span class="num">{{ load.text }}</span></button>
    <button v-if="load || hud.god.holds" v-tip="$t('ui.laydown.text')" class="square panel" data-test="hand-down" :aria-label="$t('ui.laydown')" @click="engine.quick.layDown()"><Icon name="down" /></button>
    <button v-if="hud.god.several" v-tip="tip('several')" class="square panel" data-test="hand-several" :aria-pressed="hud.several" :aria-label="$t('ui.ability.hand.several')" @click="engine.tools.toggleSeveral()"><Icon name="several" /></button>
    <button v-if="hud.god.ghost" v-tip="tip('ghost')" class="square panel" data-test="hand-push" :aria-label="$t('ui.ability.hand.ghost')" @click="engine.tools.push()"><Icon name="push" /></button>
  </section>
</template>
