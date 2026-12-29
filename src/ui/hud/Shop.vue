<script>
import { actionOf } from '../../game/keymap.js';
import { SHOP } from '../../sim/data/tribute.js';
import { unlockError } from '../../sim/systems/tribute.js';
import Icon from '../art/Icon.vue';
import { full } from '../format.js';
import Modal from '../menu/Modal.vue';
import { iconOf, itemName, priceFor } from '../shop.js';

/** Everything that costs tribute, cheapest first. */
export default {
  name: 'Shop',
  components: { Icon, Modal },
  props: { engine: { type: Object, required: true }, hud: { type: Object, required: true } },
  emits: ['close', 'offer'],
  data: () => ({ group: 'miracles', groups: Object.keys(SHOP) }),
  computed: {
    items() {
      const { sim, god } = this.engine, { unlocked, tribute } = this.hud.god;
      return SHOP[this.group].map((item) => {
        const code = unlocked.includes(item) ? 'err.tribute.owned' : tribute < priceFor(item) ? 'err.tribute.poor' : unlockError(sim, god, item) ?? '';
        return { item, name: itemName(item), icon: iconOf(item), price: priceFor(item), owned: code === 'err.tribute.owned', first: unlockError(sim, god, item) === 'err.tribute.first', poor: code === 'err.tribute.poor' };
      }).sort((a, b) => a.price - b.price);
    },
  },
  methods: {
    full,
    /** The key that opened it; the window keeps all others to itself */
    key(e) { if (!e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && actionOf(e) === 'tribute') this.$emit('close'); },
  },
};
</script>

<template>
  <Modal :heading="$t('ui.shop')" class="shop" data-test="shop" @keydown="key" @close="$emit('close')">
    <p class="price"><Icon name="tribute" /><b>{{ full(hud.god.tribute) }}</b><span>{{ $t('ui.tribute.note') }}</span></p>
    <div class="row" role="tablist"><button v-for="g in groups" :key="g" role="tab" :aria-selected="g === group" :aria-pressed="g === group" :data-test="`shop-${g}`" @click="group = g">{{ $t(`ui.shop.${g}`) }}</button></div>
    <ul class="wares">
      <li v-for="i in items" :key="i.item"><button :disabled="i.owned || i.first" :class="{ poor: i.poor }" :data-test="`ware-${i.item}`" @click="$emit('offer', i.item)">
        <Icon :name="i.icon" /><span>{{ i.name }}<small v-if="i.first && !i.owned">{{ $t('err.tribute.first') }}</small></span>
        <span class="num">{{ i.owned ? $t('ui.shop.owned') : full(i.price) }}</span>
      </button></li>
    </ul>
    <button class="bronze" data-test="shop-close" @click="$emit('close')">{{ $t('menu.done') }}</button>
  </Modal>
</template>
