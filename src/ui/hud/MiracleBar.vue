<script>
import { SIGNS_ITEM } from '../../game/tools/sign.js';
import Icon from '../art/Icon.vue';
import { priceFor } from '../shop.js';
import { vTip } from '../tip.js';
import MiracleTiles from './MiracleTiles.vue';

export default {
  name: 'MiracleBar',
  components: { Icon, MiracleTiles },
  directives: { tip: vTip },
  props: { engine: { type: Object, required: true }, hud: { type: Object, required: true } },
  emits: ['offer'],
  computed: {
    open() { return this.hud.menu === 'miracles'; },
    signs() { return this.hud.god.signs || (this.hud.god.canUnlock && priceFor(SIGNS_ITEM) !== undefined); },
  },
  methods: {
    toggle() { this.hud.menu = this.open ? '' : 'miracles'; if (this.open) this.hud.selected = 0; },
    sign() { if (!this.hud.god.signs) { this.$emit('offer', SIGNS_ITEM); return; } this.hud.menu = ''; this.engine.tools.sign(); },
    again() { this.hud.menu = ''; this.engine.tools.repeat(); },
  },
};
</script>

<template>
  <section class="miracles" :class="{ away: hud.tool || hud.god.miracle || hud.menu === 'build' }" :aria-label="$t('ui.miracles')">
    <div v-if="open" class="miracle-sheet panel">
      <MiracleTiles :engine="engine" :hud="hud" @offer="$emit('offer', $event)" @taken="hud.menu = ''" />
      <button v-if="hud.god.last" class="wide" data-test="miracle-repeat" @click="again"><Icon name="repeat" />{{ $t('ui.miracle.repeat') }}</button>
      <button v-if="signs" v-tip="$t('ui.ability.hand.signs.desc')" class="wide" data-test="sign" @click="sign"><Icon :name="hud.god.signs ? 'sign' : 'lock'" />{{ $t('ui.sign') }}</button>
    </div>
    <button class="round miracle-button" data-test="miracles-open" :aria-expanded="open" :aria-label="$t(open ? 'ui.close' : 'ui.miracles')" @click="toggle"><Icon :name="open ? 'close' : 'mana'" /><b v-if="!open" class="tag">{{ $t('ui.miracles') }}</b></button>
  </section>
</template>
