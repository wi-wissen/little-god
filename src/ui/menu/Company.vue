<script>
import Icon from '../art/Icon.vue';
import { full } from '../format.js';
import { companyPrice, peoplePrice } from '../../sim/systems/goals/company.js';

/** Who comes along into the next land for tribute: one platoon of the best, a catapult, single people. */
export default {
  name: 'Company',
  components: { Icon },
  props: { offer: { type: Object, required: true }, tribute: { type: Number, required: true }, modelValue: { type: Object, required: true } },
  emits: ['update:modelValue'],
  computed: {
    price() { return companyPrice(this.offer, this.modelValue); },
    next() { const n = this.modelValue.people; return peoplePrice(n + 1) - peoplePrice(n); },
  },
  methods: {
    full,
    /** Can it still be paid with this change? */
    fits(change) { const n = companyPrice(this.offer, { ...this.modelValue, ...change }); return n >= 0 && n <= this.tribute; },
    set(change) { this.$emit('update:modelValue', { ...this.modelValue, ...change }); },
  },
};
</script>

<template>
  <section class="company" data-test="company">
    <h3>{{ $t('ui.company') }}</h3>
    <p class="note">{{ $t('ui.company.text') }}</p>
    <button v-for="v in offer.veterans" :key="v.arm" :class="{ on: modelValue.arm === v.arm }" :aria-pressed="modelValue.arm === v.arm" :disabled="modelValue.arm !== v.arm && !fits({ arm: v.arm })" :data-test="`company-${v.arm}`" @click="set({ arm: modelValue.arm === v.arm ? '' : v.arm })">
      <span>{{ v.men }} {{ $t(`arm.${v.arm}`) }}, {{ $t('ui.company.level', { n: v.level }) }}</span><b class="num"><Icon name="tribute" />{{ full(v.price) }}</b>
    </button>
    <button v-if="offer.catapult" :class="{ on: modelValue.catapult }" :aria-pressed="!!modelValue.catapult" :disabled="!modelValue.catapult && !fits({ catapult: 1 })" data-test="company-catapult" @click="set({ catapult: modelValue.catapult ? 0 : 1 })">
      <span>{{ $t('arm.catapult') }}</span><b class="num"><Icon name="tribute" />{{ full(offer.catapult) }}</b>
    </button>
    <div v-if="offer.people" class="people">
      <button :disabled="!modelValue.people" :aria-label="$t('ui.company.less')" data-test="company-less" @click="set({ people: modelValue.people - 1 })">−</button>
      <span data-test="company-people">{{ $t('ui.company.people', { n: modelValue.people }) }}</span>
      <button :disabled="modelValue.people >= offer.people || !fits({ people: modelValue.people + 1 })" :aria-label="$t('ui.company.more', { n: full(next) })" data-test="company-more" @click="set({ people: modelValue.people + 1 })">+<b v-if="modelValue.people < offer.people" class="num"><Icon name="tribute" />{{ full(next) }}</b></button>
    </div>
    <p v-if="price > 0" class="sum" data-test="company-price">{{ $t('ui.company.price', { n: full(price), left: full(tribute - price) }) }}</p>
  </section>
</template>
