<script>
import { CREATURE } from '../../sim/data/creature.js';
import { portrait } from '../../key/beasts.js';
import { NAMES } from '../names.js';

/** Before the first land: who sits on the headland? */
export default {
  name: 'ChooseCreature',
  emits: ['begin', 'back'],
  data: () => ({ species: CREATURE.species, base: import.meta.env?.BASE_URL ?? '', chosen: 'lion', name: NAMES.lion[0], own: false }),
  methods: {
    portrait,
    choose(s) { this.chosen = s; if (!this.own) this.name = NAMES[s][0]; },
    another() { const list = NAMES[this.chosen]; this.name = list[(list.indexOf(this.name) + 1) % list.length]; this.own = false; },
    begin() { this.$emit('begin', { species: this.chosen, name: this.name.trim() || NAMES[this.chosen][0] }); },
  },
};
</script>

<template>
  <form class="choose" data-test="choose" @submit.prevent="begin">
    <h2>{{ $t('menu.choose') }}</h2>
    <div class="species" role="radiogroup" :aria-label="$t('menu.choose')">
      <button v-for="s in species" :key="s" type="button" role="radio" :aria-checked="s === chosen" :data-test="`species-${s}`" @click="choose(s)"><span class="beast"><picture><source type="image/avif" :srcset="portrait(base, s, 'good', 'avif')"><img :src="portrait(base, s, 'good', 'webp')" alt="" width="384" height="640" decoding="async"></picture></span><span class="kind">{{ $t(`species.${s}`) }}</span></button>
    </div>
    <p class="tempt" aria-live="polite">{{ $t(`menu.species.${chosen}`) }}</p>
    <label class="name"><span>{{ $t('menu.name') }}</span><input v-model="name" type="text" maxlength="16" autocomplete="off" data-test="creature-name" @input="own = true"></label>
    <div class="row">
      <button type="button" data-test="name-another" @click="another">{{ $t('menu.name.another') }}</button>
      <button type="button" @click="$emit('back')">{{ $t('menu.back') }}</button>
      <button class="key-main" data-test="begin">{{ $t('menu.begin') }}</button>
    </div>
  </form>
</template>
