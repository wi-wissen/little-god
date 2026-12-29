<script>
import { BUILDINGS } from '../../sim/data/buildings.js';
import Icon from '../art/Icon.vue';
import { full } from '../format.js';
import Modal from '../menu/Modal.vue';
import { itemName, itemText, priceFor } from '../shop.js';

/** Ask before tribute is spent. */
export default {
  name: 'Offer',
  components: { Icon, Modal },
  props: { engine: { type: Object, required: true }, item: { type: String, required: true }, tribute: { type: Number, required: true }, /** Own town with its stores */ town: { type: Object, default: null } },
  emits: ['close'],
  computed: {
    /** What a building costs later on and what it brings: bought for tribute it is still not built */
    facts() {
      const b = Object.hasOwn(BUILDINGS, this.item) ? BUILDINGS[this.item] : null, { town } = this;
      if (!b) return [];
      const stuff = ['wood', 'ore'].filter((r) => b[r]).map((r) => ({ icon: r, text: this.$t(`ui.offer.${r}`, { n: full(b[r]) }), lacks: town ? Math.max(0, b[r] - town[r]) : 0 }));
      if (b.line) stuff.push({ icon: 'info', text: this.$t('ui.build.wall'), lacks: 0 });
      return [...stuff, ...(b.beds ? [{ icon: 'bed', text: this.$t('ui.build.beds', { n: b.beds }), lacks: 0 }] : []), ...(b.impress ? [{ icon: 'star', text: this.$t('ui.build.impress', { n: full(b.impress) }), lacks: 0 }] : [])];
    },
    name() { return itemName(this.item); }, text() { return itemText(this.item); },
    price() { return priceFor(this.item) ?? 0; }, lacking() { return Math.max(0, this.price - this.tribute); },
  },
  methods: { full, buy() { this.engine.command('unlock', { item: this.item }); this.$emit('close'); } },
};
</script>

<template>
  <Modal :heading="name" data-test="offer" @close="$emit('close')">
    <p v-if="text">{{ text }}</p>
    <ul v-if="facts.length" class="facts offer-facts" data-test="offer-facts"><li v-for="f in facts" :key="f.text"><Icon :name="f.icon" /><span>{{ f.text }}<small v-if="f.lacks" class="lacking">{{ $t('ui.offer.short', { n: full(f.lacks) }) }}</small></span></li></ul>
    <p class="price"><Icon name="tribute" /><b>{{ full(price) }}</b><span>{{ $t('ui.offer.have', { n: full(tribute) }) }}</span></p>
    <p v-if="lacking" class="lacking">{{ $t('ui.offer.lacking', { n: full(lacking) }) }}</p>
    <div class="row stay">
      <button data-test="offer-no" @click="$emit('close')">{{ $t('ui.offer.no') }}</button>
      <button class="bronze deed" data-test="offer-buy" :disabled="lacking > 0" @click="buy"><span><b>{{ $t('ui.offer.buy') }}</b><small>{{ full(price) }} {{ $t('ui.tribute') }}</small></span></button>
    </div>
  </Modal>
</template>
