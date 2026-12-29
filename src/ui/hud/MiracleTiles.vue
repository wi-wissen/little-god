<script>
import Icon from '../art/Icon.vue';
import { full, short } from '../format.js';
import { itemName, itemText, priceFor } from '../shop.js';
import { vTip } from '../tip.js';
import { device } from '../words.js';
import SignGlyph from './SignGlyph.vue';
import Told from './Told.vue';

/** One tile per miracle: into the hand, or the offer to unlock it. In the menu and on the card of an altar. */
export default {
  name: 'MiracleTiles',
  components: { Icon, SignGlyph, Told },
  directives: { tip: vTip },
  props: { engine: { type: Object, required: true }, hud: { type: Object, required: true } },
  emits: ['offer', 'taken'],
  data: () => ({ device, touched: '' }),
  computed: {
    told() { return this.device.kind === 'touch' ? this.items.find((m) => m.key === this.touched)?.tip ?? null : null; },
    items() {
      return this.hud.miracles.map((m) => {
        const name = itemName(m.key), note = !m.unlocked ? this.$t('ui.build.locked', { n: full(priceFor(m.key)) }) : !m.ready ? this.$t('err.miracle.mana') : this.$t('ui.miracle.cost', { n: full(m.mana) });
        return { ...m, name, short: short(m.unlocked ? m.mana : priceFor(m.key)), state: !m.unlocked ? 'locked' : m.ready ? 'free' : 'poor', off: m.unlocked ? !m.ready : !this.hud.god.canUnlock, tip: { title: name, text: itemText(m.key), note, into: () => { this.touched = m.key; } } };
      });
    },
  },
  methods: {
    take(m) {
      if (m.off) return;
      if (m.state === 'locked') { this.$emit('offer', m.key); return; }
      this.$emit('taken');
      this.engine.tools.prepare(m.key);
    },
  },
};
</script>

<template>
  <button v-for="m in items" :key="m.key" v-tip="m.tip" class="tile" :class="m.state" :aria-disabled="m.off" :data-test="`miracle-${m.key}`" @click="take(m)">
    <Icon :name="`m_${m.key}`" />
    <span class="tile-name">{{ m.name }}</span>
    <span class="cost"><Icon :name="m.state === 'locked' ? 'lock' : 'mana'" />{{ m.short }}</span>
    <SignGlyph v-if="hud.god.signs && m.unlocked" class="corner" :miracle="m.key" />
  </button>
  <Told :tip="told" />
</template>
