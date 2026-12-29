<script>
import { buildingName, full, textOr } from '../format.js';
import Icon from '../art/Icon.vue';
import { has, t } from '../../i18n/index.js';
import { itemName } from '../shop.js';
import { tooMany } from '../clear.js';

export default {
  name: 'Feed',
  components: { Icon },
  emits: ['go'],
  props: { messages: { type: Array, required: true }, /** whatever else may move the column or the speaker's card */ beside: { type: String, default: '' } },
  data: () => ({ skip: 0 }),
  watch: { messages: 'fit', beside: 'fit' },
  mounted() { addEventListener('resize', this.fit); this.fit(); },
  unmounted() { removeEventListener('resize', this.fit); },
  methods: {
    /** Low screens have no room for all messages above whoever speaks and the creature's button, all the more with the quest book open: the oldest wait behind. The card finds its own place first, so once more in the next frame. */
    async fit() { await this.$nextTick(); this.measure(); requestAnimationFrame(this.measure); },
    /** In one go, so that nothing is drawn in between and two measurements cannot meet */
    measure() {
      const rows = [...(this.$refs.list?.$el.querySelectorAll('li:not(.fade-leave-active)') ?? [])];
      for (const e of rows) e.classList.remove('late');
      const at = rows.map((e) => e.getBoundingClientRect());
      this.skip = Math.max(0, ...['.dialogue', '.creature-button'].map((s) => tooMany(at, document.querySelector(s)?.getBoundingClientRect())));
      rows.forEach((e, i) => e.classList.toggle('late', i < this.skip));
      // What goes through the creature's head is worth less than news: it steps back as long as they reach that far down
      const thought = document.querySelector('.thought'), last = at[this.skip < at.length ? at.length - 1 : -1], box = thought?.getBoundingClientRect();
      thought?.classList.toggle('behind', !!last && last.bottom > box.top && last.left < box.right);
    },
    text({ key, params, count }) {
      const p = { ...params };
      if (p.building) p.name = buildingName(p.building);
      if (p.job) p.name = textOr(`job.${p.job}`, 'ui.job.none');
      if (p.item) p.name = itemName(p.item);
      if (p.quest) p.name = textOr(p.quest, 'ui.quest.some');
      if (p.deed) p.deed = this.$t(`deed.${p.deed}`);
      if (p.skill) Object.assign(p, { skill: this.$t(`skill.${p.skill}`), step: this.$t(`skill.step.${p.step}`) });
      if ('town' in p) p.town = textOr(`town.${p.town}`, 'ui.town.there');
      if (p.who) p.who = this.$t(`rival.who.${p.who.mind}`, { town: this.$t(`town.${p.who.home}`) });
      if (p.cause) p.cause = this.$t(`rival.cause.${p.cause}`);
      if ('mood' in p) p.mood = this.$t(`rival.mood.${p.mood}`);
      if (p.n) p.n = full(p.n);
      // what the tribute is for, if it has a name
      const why = p.reason && [`aim.${p.reason}`, p.reason.replace('won.', 'land.')].find(has);
      const by = p.helper ? `${this.$t(`who.${p.helper}`)}: ` : '';
      return by + (why ? `${t(why)}: ` : '') + this.$t(key, p) + (count > 1 ? ` ×${count}` : '');
    },
  },
};
</script>

<template>
  <TransitionGroup ref="list" name="fade" @after-leave="fit" @after-enter="fit" tag="ul" class="feed" aria-live="polite" data-test="feed">
    <li v-for="(m, i) in messages" :key="m.id" :class="[m.tone, { there: m.at, late: i < skip }]"><button v-if="m.at" data-test="feed-go" @click="$emit('go', m.at)"><span>{{ text(m) }}</span><Icon name="target" /><span class="sr">{{ $t('ui.army.go') }}</span></button><p v-else>{{ text(m) }}</p></li>
  </TransitionGroup>
</template>
