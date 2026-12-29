<script>
import Icon from '../art/Icon.vue';
import { moodIcon } from '../art/icons.js';
import { buildingName, textOr } from '../format.js';
import Portrait from '../art/Portrait.vue';
import { faceOf } from '../art/people.js';
import { PORTRAITS } from '../art/portraits.js';
import Card from './Card.vue';
import Needs from './Needs.vue';
import { localOf } from './kambara.js';

export default {
  name: 'PersonCard',
  components: { Card, Icon, Needs, Portrait },
  props: { engine: { type: Object, required: true }, info: { type: Object, required: true } },
  emits: ['close', 'pulling', 'offer'],
  computed: {
    local() { return localOf(this.info); },
    heading() { const { stage, sex } = this.info; return this.local?.name ?? textOr(`who.${this.info.named}`, `ui.person.${stage}.${sex}`); },
    face() { const f = faceOf(this.info.named, this.engine.hud.land); return Object.hasOwn(PORTRAITS, f) ? f : ''; },
    sub() { return this.info.named ? '' : this.$t('ui.person.age', { n: this.info.years }); },
    job() {
      const { job, disciple, stage } = this.info;
      if (stage !== 'adult') return this.$t(`ui.person.${stage}.job`);
      return job ? this.$t(disciple ? 'ui.person.disciple' : 'ui.person.helps', { job: textOr(`job.${job}`, 'ui.job.none') }) : this.$t('ui.job.none');
    },
    act() { return textOr(`ui.act.${this.info.act}`, 'ui.act.idle'); },
    home() { return this.info.home ? this.$t('ui.person.home', { name: buildingName(this.info.home) }) : this.$t('ui.person.homeless'); },
    mood() { return moodIcon(this.info.mood); },
  },
};
</script>

<template>
  <Card :heading="heading" :sub="sub" @close="$emit('close')">
    <template #icon><Portrait v-if="face" :who="face" /><span v-else class="medal"><Icon :name="mood" /></span></template>
    <p class="lead">{{ act }}</p>
    <ul class="facts">
      <li><Icon name="hammer" />{{ job }}</li>
      <li :class="{ lacking: !info.home }"><Icon name="need_home" />{{ home }}</li>
      <li><Icon :name="mood" />{{ $t(`ui.${mood}`) }}</li>
      <li v-if="info.hp < 100"><Icon name="hp" />{{ $t('ui.health', { n: info.hp }) }}</li>
      <li v-if="info.carry"><Icon :name="info.carry.res" />{{ $t('ui.person.carries', { n: info.carry.amount, res: $t(`ui.${info.carry.res}`) }) }}</li>
    </ul>
    <p v-if="info.spared" class="note" data-test="person-spared">{{ $t('ui.person.spared') }}</p>
    <p v-if="local?.quote" class="note" data-test="kambara-quote">{{ $t(local.quote) }}</p>
    <Needs :needs="info.needs" />
    <p v-if="info.mine && info.stage === 'adult'" class="note">{{ $t('ui.person.note') }}</p>
  </Card>
</template>
