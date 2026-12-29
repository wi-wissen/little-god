<script>
import Icon from '../art/Icon.vue';
import { full, landName } from '../format.js';
import { LAND_ORDER } from '../../sim/lands/index.js';
import { wayOf } from '../journey.js';
import Company from './Company.vue';
import JourneyMap from './JourneyMap.vue';
import Modal from './Modal.vue';

/** Ticks per minute of play */
const MINUTE = 600;

/** The land is decided: what has become of it, what comes along, where the journey goes. */
export default {
  name: 'EndScreen',
  components: { Company, Icon, JourneyMap, Modal },
  props: { hud: { type: Object, required: true }, next: { type: String, default: '' }, journey: { type: Object, default: () => ({}) }, /** companyOf(): who could come along for tribute */ offer: { type: Object, default: null } },
  data: () => ({ company: { arm: '', catapult: 0, people: 0 } }),
  emits: ['stay', 'again', 'next', 'quit'],
  computed: {
    won() { return this.hud.over === 'won'; },
    /** A land of the campaign, not free play */
    story() { return LAND_ORDER.includes(this.hud.land); },
    /** How the land was won, as the journey remembers it; the reputation is what the deeds add up to now */
    way() { return this.journey[this.hud.land]?.way ?? wayOf(this.hud.god.alignment * 10); },
    facts() {
      const { town: t, tick, god, quests } = this.hud, a = god.alignment;
      return [
        ['time', this.$t('ui.sum.minutes', { n: Math.max(1, Math.round(tick / MINUTE)) })], ...(t ? [['people', full(t.people)], ['mood', `${t.mood} %`], ['impress', full(t.impress)]] : []),
        ...(quests.length ? [['quests', `${quests.filter((q) => q.done).length}/${quests.length}`]] : []),
        ['alignment', this.$t(`ui.sum.${{ g: 'good', b: 'evil', n: 'between' }[wayOf(a * 10)]}`, { n: Math.abs(a) })],
      ];
    },
    /** docs/KAMPAGNE.md, section 3: "Was mitkommt" */
    along() {
      const { god, creature: c } = this.hud;
      return [
        ['tribute', this.$t('ui.along.tribute', { n: full(god.tribute) })], ...(god.unlocked.length ? [['lock', this.$t(god.unlocked.length === 1 ? 'ui.along.unlocked.one' : 'ui.along.unlocked', { n: god.unlocked.length })]] : []),
        ...(c ? [['paw', this.$t('ui.along.creature', { name: c.name || this.$t(`species.${c.species}`), m: (c.height / 10).toFixed(1).replace('.', this.$i18n.lang === 'de' ? ',' : '.') })]] : []),
      ];
    },
  },
  methods: {
    landName,
    /** Free play: who took the last town, and what would have helped */
    fall({ how, town, who }) { return this.$t(`ui.lost.${how}`, { town: this.$t(`town.${town}`), who: who ? this.$t(`rival.who.${who.mind}`, { town: this.$t(`town.${who.home}`) }) : '' }); },
  },
};
</script>

<template>
  <Modal :heading="$t(`result.${hud.over}`)" class="end" :data-test="`land-${hud.over}`" @close="$emit('stay')">
    <p>{{ won ? $t(`ui.won.${story ? way : hud.quests.length ? 'own' : 'free'}`) : hud.fell ? fall(hud.fell) : $t('ui.lost.text') }}</p>
    <dl class="summary"><template v-for="[k, v] in facts" :key="k"><dt>{{ $t(`ui.sum.${k}`) }}</dt><dd>{{ v }}</dd></template></dl>
    <template v-if="won && story">
      <section class="along"><h3>{{ $t('ui.along') }}</h3>
      <ul class="facts"><li v-for="[icon, text] in along" :key="icon"><Icon :name="icon" />{{ text }}</li></ul></section>
      <Company v-if="offer && (offer.people || offer.catapult || offer.veterans.length)" v-model="company" :offer="offer" :tribute="hud.god.tribute" />
      <JourneyMap :done="journey" :here="next ? '' : hud.land" :next="next" />
      <p v-if="!next" class="note">{{ $t('ui.won.last') }}</p>
    </template>
    <footer class="ways-on">
      <button v-if="won && story && next" class="bronze" data-test="next-land" @click="$emit('next', { ...company })">{{ $t('result.next') }}: {{ landName(next) }}</button>
      <button v-else-if="!(won && story)" class="bronze" data-test="end-again" @click="$emit('again')">{{ $t(won ? 'ui.won.again' : 'result.again') }}</button>
      <div class="row"><button data-test="end-stay" @click="$emit('stay')">{{ $t(won ? 'result.stay' : 'ui.lost.stay') }}</button>
      <button data-test="end-quit" @click="$emit('quit')">{{ $t('menu.quit') }}</button></div>
    </footer>
  </Modal>
</template>
