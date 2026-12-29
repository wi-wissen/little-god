<script>
import Face from '../art/Face.vue';
import Icon from '../art/Icon.vue';
import { CREATURE, DEALS } from '../../sim/data/creature.js';
import { callCreature } from '../../game/tools/creature.js';
import { buildingName, full, signed, textOr } from '../format.js';
import { roleColour } from '../../render/signs/tones.js';
import { itemName, priceFor } from '../shop.js';
import { vTip } from '../tip.js';
import Card from './Card.vue';
import Needs from './Needs.vue';

export default {
  name: 'CreatureCard',
  components: { Card, Face, Icon, Needs },
  directives: { tip: vTip },
  props: { engine: { type: Object, required: true }, info: { type: Object, required: true } },
  emits: ['close', 'pulling', 'offer'],
  data: () => ({ roles: CREATURE.roles, fit: CREATURE.recovered / 10, deeds: DEALS.deeds, most: DEALS.most, helpers: ['', 'flaum', 'russ', 'both'], mind: false, choosing: false }),
  computed: {
    name() { return this.info.name || this.$t(`species.${this.info.species}`); },
    sub() { const h = (this.info.height / 10).toFixed(1); return `${this.$t(`species.${this.info.species}`)}, ${this.$t(`ui.age.${this.info.age}`)} · ${this.$i18n.lang === 'de' ? h.replace('.', ',') : h} m`; },
    thought() {
      const { thought: k, act } = this.info;
      return k ? textOr(`thought.${k}`, `deed.${k}`) : act === 'go' ? this.$t('ui.creature.go') : act ? textOr(`deed.${act}`, 'ui.creature.idle') : this.$t('ui.creature.idle');
    },
    word() { const { value } = this.info.lesson; return this.info.lean.find((l) => l.deed === this.info.lesson.deed)?.word ?? (value > 0 ? 'often' : 'sometimes'); },
    /** Next level of the role it has */
    level() {
      const { role } = this.info, { unlocked, canUnlock } = this.engine.hud.god, item = [1, 2].map((n) => `creature.${role}.${n}`).find((k) => !unlocked.includes(k));
      return canUnlock && item && priceFor(item) !== undefined ? { item, name: itemName(item), price: full(priceFor(item)) } : null;
    },
    /** The strongest likings first */
    list() { return [...this.info.lean].sort((a, b) => Math.abs(b.value) - Math.abs(a.value)); },
  },
  methods: {
    /** Colour of a role, the same as that of its blanket */
    tone(role) { return roleColour(role, this.info.align < -20 ? 1 : 0); },
    signed,
    blanket() { if (this.info.blanket) this.engine.command('creatureLeash', { off: 1 }); else this.engine.tools.start('blanket'); },
    call() { callCreature(this.engine); },
    deal(deed, on) { this.engine.command('creatureDeal', { deed, on: on ? 1 : 0 }); this.choosing = false; },
    place() { const { blanket } = this.info; return blanket?.type ? buildingName(blanket.type) : this.$t('ui.blanket.here'); },
  },
};
</script>

<template>
  <Card class="creature-card" :heading="name" :sub="sub" @close="$emit('close')">
    <template #icon><Face :species="info.species" :align="info.align" /></template>
    <p class="lead quote" data-test="creature-thought">{{ info.faint ? $t('thought.faint') : thought }}</p>
    <div v-if="info.mine" class="actions" data-test="creature-ways">
      <button v-tip="$t('ui.call.text')" data-test="call" @click="call"><Icon name="call" />{{ $t('ui.call') }}</button>
      <button v-tip="(info.blanket ? `${$t('ui.blanket.at', { place: place() })} ` : '') + $t('ui.blanket.text')" data-test="blanket" :aria-pressed="!!info.blanket" @click="blanket"><Icon name="blanket" />{{ info.blanket ? $t('ui.blanket.off') : $t('ui.blanket.on') }}</button>
    </div>
    <Needs v-if="info.mine" :needs="info.needs" />
    <div class="vital" data-test="creature-health">
      <p><Icon name="hp" />{{ $t('ui.duel.hp') }}<b class="num">{{ info.hp }} %</b></p>
      <div class="bar" role="meter" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="info.hp" :aria-label="$t('ui.duel.hp')"><i :class="{ bad: info.weak }" :style="{ width: `${info.hp}%` }" /><u :style="{ left: `${fit}%` }" /></div>
      <small v-if="info.weak && info.mine">{{ $t('ui.creature.weak', { n: fit }) }}</small>
    </div>
    <div class="vital" data-test="creature-alignment">
      <p><Icon name="free" />{{ $t('ui.align') }}<b class="num">{{ $t(`ui.kind.${info.kindness}`) }}, {{ signed(info.align) }} %</b></p>
      <div class="scale nature" role="meter" aria-valuemin="-100" aria-valuemax="100" :aria-valuenow="info.align" :aria-label="$t('ui.align')"><u :style="{ left: `${50 + info.align / 2}%` }" /></div>
    </div>
    <template v-if="info.mine">
      <div class="vital" data-test="creature-trust">
        <p v-tip.tap="{ title: $t('ui.trust'), text: $t('ui.trust.text') }"><Icon name="hand" />{{ $t('ui.trust') }}<b>{{ $t(`ui.trust.${info.trust.step}`) }}</b></p>
        <div class="bar" role="meter" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="info.trust.value" :aria-label="$t('ui.trust')"><i :class="{ bad: info.trust.step === 0 }" :style="{ width: `${info.trust.value}%` }" /></div>
      </div>
      <div class="lesson" data-test="lesson">
        <p>{{ info.halted ? $t(`deed.${info.halted}`) : info.lesson.deed ? $t(`deed.${info.lesson.deed}`) : $t('ui.lesson.none') }}<b v-if="info.lesson.deed">{{ $t(`lean.${word}`) }}</b></p>
        <div class="scale" role="meter" aria-valuemin="-100" aria-valuemax="100" :aria-valuenow="info.lesson.value" :aria-label="$t('ui.lesson')"><i :class="{ bad: info.lesson.value < 0 }" :style="{ left: `${Math.min(50, 50 + info.lesson.value / 2)}%`, width: `${Math.abs(info.lesson.value) / 2}%` }" /><u :style="{ left: `${50 + info.lesson.value / 2}%` }" /></div>
        <small data-test="lesson-how">{{ $t(info.held ? 'ui.lesson.held' : info.halted ? 'ui.lesson.swap' : 'ui.lesson.how') }}</small>
      </div>
      <p v-if="info.nature" class="note nature-word" data-test="nature"><b>{{ $t(`nature.${info.nature}`) }}</b> {{ $t(`nature.${info.nature}.text`) }}</p>
      <ul v-if="info.vices.length" class="vices" data-test="vices">
        <li v-for="v in info.vices" :key="v.vice"><p>{{ $t(`vice.${v.vice}`) }}<b>{{ $t(`vice.step.${v.step}`) }}</b></p><span class="bar"><i class="bad" :style="{ width: `${v.value}%` }" /></span><small>{{ $t(`vice.${v.vice}.why`) }} {{ $t(`vice.${v.vice}.help`) }}</small></li>
      </ul>
      <div class="helpers" role="group" :aria-label="$t('ui.helper')" data-test="helpers">
        <p>{{ $t('ui.helper') }}</p>
        <button v-for="h in helpers" :key="h" :aria-pressed="info.helper === h" :data-test="`helper-${h || 'none'}`" @click="engine.command('creatureHelper', { who: h })">{{ $t(`helper.${h || 'none'}`) }}</button>
        <small>{{ $t(`helper.${info.helper || 'none'}.text`) }}</small>
      </div>
      <div class="roles" role="group" :aria-label="$t('ui.role')">
        <button v-for="r in roles" :key="r" :aria-pressed="info.role === r" :data-test="`role-${r}`" @click="engine.command('creatureRole', { role: r })"><Icon :name="r" :style="{ '--role': tone(r) }" class="role-sign" /><span>{{ $t(`ui.role.${r}`) }}</span></button>
      </div>
      <button v-if="level" class="offer" data-test="creature-level" @click="$emit('offer', level.item)"><Icon name="lock" />{{ level.name }}<span class="num"><Icon name="tribute" />{{ level.price }}</span></button>
      <button class="mind-open" data-test="mind" :aria-expanded="mind" @click="mind = !mind"><Icon name="scroll" />{{ $t('ui.mind') }}</button>
      <div v-if="mind" class="mind">
        <h3>{{ $t('ui.skills') }}</h3>
        <ul class="facts skills" data-test="skills">
          <li v-for="k in info.skills" :key="k.skill"><span>{{ $t(`skill.${k.skill}`) }}</span><span class="bar"><i :style="{ width: `${k.value}%` }" /></span><b>{{ $t(`skill.step.${k.step}`) }}</b></li>
        </ul>
        <h3>{{ $t('ui.deals', { n: info.deals.length, most }) }}</h3>
        <ul v-if="info.deals.length" class="deals" data-test="deals">
          <li v-for="d in info.deals" :key="d">{{ $t(`deal.${d}`) }}<button class="plain" :data-test="`undeal-${d}`" :aria-label="$t('ui.deals.drop')" @click="deal(d, false)"><Icon name="close" /></button></li>
        </ul>
        <p class="note">{{ $t(info.deals.length ? 'ui.deals.trust' : 'ui.deals.none') }}</p>
        <button v-if="info.deals.length < most" data-test="deal-add" :aria-expanded="choosing" @click="choosing = !choosing">{{ $t('ui.deals.add') }}</button>
        <div v-if="choosing" class="deal-choice"><button v-for="d in deeds.filter((k) => !info.deals.includes(k))" :key="d" :data-test="`deal-${d}`" @click="deal(d, true)">{{ $t(`deal.${d}`) }}</button></div>
        <h3>{{ $t('ui.likes') }}</h3>
        <p v-if="!list.length" class="note">{{ $t('ui.mind.none') }}</p>
        <ul class="likes" data-test="likes"><li v-for="l in list" :key="l.deed"><p>{{ $t(`deed.${l.deed}`) }}<b>{{ $t(`lean.${l.word}`) }}</b></p><small>{{ $t(`ui.why.${l.why}`) }}</small></li></ul>
        <h3>{{ $t('ui.body') }}</h3>
        <ul class="facts">
          <li v-for="(v, k) in info.body" :key="k"><span>{{ $t(`ui.body.${k}`) }}</span><span class="bar"><i :style="{ width: `${v}%` }" /></span></li>
        </ul>
      </div>
    </template>
  </Card>
</template>
