<script>
import Icon from '../art/Icon.vue';
import Portrait from '../art/Portrait.vue';
import { has } from '../../i18n/index.js';
import { countOf, full } from '../format.js';
import { spoken } from '../words.js';

const ORDER = ['gold', 'silver', 'bronze', 'aim'];

export default {
  name: 'Quests',
  components: { Icon, Portrait },
  props: { /** A world of one's own without a story */ own: Boolean, quests: { type: Array, required: true }, /** Free play: the other gods and a word of advice (game/rivals.js) */ rivals: { type: Array, default: () => [] }, advice: { type: Object, default: null }, aims: { type: Array, default: () => [] }, /** Small hidden things, once there is one: [{ land, id, way, line? }] */ trifles: { type: Array, default: () => [] }, /** Id of what was asked for last */ asked: { type: String, default: '' } },
  emits: ['go', 'moved', 'skip'],
  data: () => ({ open: false, all: false, /** The list goes on below its edge */ more: false }),
  mounted() { window.addEventListener('keydown', this.key); window.addEventListener('resize', this.look); },
  updated() { this.look(); this.$emit('moved'); },
  beforeUnmount() { window.removeEventListener('keydown', this.key); window.removeEventListener('resize', this.look); },
  computed: {
    found() { return this.trifles.filter((t) => t.way).length; },
    base: () => import.meta.env.BASE_URL,
    running() { return this.quests.filter((q) => !q.done).sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind)); },
    now() { return this.running.find((q) => q.id === this.asked); },
    /** What the player should do next, always in view */
    next() { return this.now ?? this.running.find((q) => q.kind === 'gold') ?? this.running.find((q) => q.kind !== 'aim'); },
    main() { return this.running.filter((q) => q.kind !== 'aim'); },
    list() { return this.all ? [...this.main, ...this.running.filter((q) => q.kind === 'aim'), ...this.quests.filter((q) => q.done)] : this.main; },
    /** The book: what was just asked for, then a section per kind */
    book() { const { now } = this; return [{ kind: 'now', list: now ? [now] : [] }, ...ORDER.map((kind) => ({ kind, list: this.list.filter((q) => q.kind === kind && q !== now) }))].filter((s) => s.list.length); },
    /** Free play has no quests: the rivals are the task */
    alive() { return this.rivals.filter((r) => r.towns).length; },
    aimless() { return this.own && !this.quests.length; },
    title() { return this.rivals.length && !this.main.length ? this.$t(this.alive === 1 ? 'rival.left.one' : 'rival.left', { n: this.alive }) : this.$t('ui.quests'); },
    done() { return this.quests.filter((q) => q.done).length + this.aims.filter((a) => a.done).length; },
    /** What is reached, and of every kind the next step; the nearest first */
    feats() {
      const seen = new Set(), next = this.aims.filter((a) => !a.done && !seen.has(a.what) && seen.add(a.what));
      return [...next.sort((a, b) => b.progress / b.goal - a.progress / a.goal), ...this.aims.filter((a) => a.done)];
    },
  },
  methods: {
    countOf, full, spoken,
    /** A quest that is measured by one thing alone counts like this thing */
    whole: (q) => countOf(q.parts.length === 1 && q.parts[0].goal === q.goal ? q.parts[0] : q, true),
    look() { const e = this.$refs.list; this.more = !!e && e.scrollHeight - e.scrollTop - e.clientHeight > 8; },
    toggle() { this.open = !this.open; },
    key(e) { if (e.code === 'Escape' && this.open) { this.open = false; this.$refs.button.focus(); } },
    share: (q) => `${Math.min(100, Math.round((q.progress * 100) / Math.max(1, q.goal)))}%`,
    /** What is counted: "Finished buildings: Villa" */
    part(p) {
      const what = p.what && ['building', 'res', 'job', 'deed', 'ui.thing', 'town'].map((k) => `${k}.${p.what}`).find(has);
      return this.$t(`goal.${p.is}`) + (what ? `: ${this.$t(what)}` : '');
    },
    /** An author may leave a way without words */
    waysOf: (q) => q.ways.filter((w) => w.parts.length || spoken(w.text)),
    go(q) { if (q.at) { this.open = false; this.$emit('go', q.at); } },
  },
};
</script>

<template>
  <section class="quests">
    <button ref="button" class="quest-button panel" data-test="quests" :aria-expanded="open" :aria-label="rivals.length && !main.length ? title : $t('ui.quests.left', { n: main.length })" @click="toggle"><Icon name="scroll" /><span class="quest-title">{{ next && !open ? $t(next.title) : title }}</span><b v-if="next && !open && next.goal > 1" class="num">{{ whole(next) }}</b></button>
    <div v-if="open" ref="list" class="quest-list panel" :class="{ more }" data-test="quest-list" @scroll.passive="look">
      <section v-if="rivals.length" class="others" data-test="rivals">
        <h2 class="quest-kind">{{ $t('skirmish.rivals') }}</h2>
        <p class="note">{{ $t('skirmish.aim') }}</p>
        <p v-if="advice" class="advice" data-test="advice"><Icon name="scroll" /><span><b>{{ $t('rival.next') }}</b> {{ $t(`rival.next.${advice.what}`, { town: $t(`town.${advice.town}`), n: full(advice.n) }) }}</span><button class="quest-go" data-test="show-advice" @click="go(advice)"><Icon name="target" /><span>{{ $t('ui.quest.show') }}</span></button></p>
        <ul><li v-for="r in rivals" :key="r.god" :class="{ done: !r.towns }" :data-test="`rival-${r.god}`"><div class="quest">
          <Icon :name="r.towns ? 'fight' : 'check'" />
          <span class="quest-text"><b>{{ $t(`rival.who.${r.mind}`, { town: $t(`town.${r.home}`) }) }}</b><span>{{ r.towns ? $t(r.towns === 1 ? 'rival.has.one' : 'rival.has', { towns: r.towns, n: full(r.people), men: full(r.soldiers) }) : $t('rival.out') }}</span><span v-if="r.towns" class="mood" :class="{ cross: r.mood > 1 }" :data-test="`mood-${r.god}`">{{ $t('rival.mood', { mood: $t(`rival.mood.${r.mood}`) }) }}</span></span>
          <button v-if="r.at" class="quest-go" :aria-label="`${$t('ui.quest.show')}: ${$t(`town.${r.home}`)}`" @click="go(r)"><Icon name="target" /><span>{{ $t('ui.quest.show') }}</span></button>
        </div></li></ul>
      </section>
      <section v-for="s in book" :key="s.kind">
      <h2 class="quest-kind" :class="s.kind">{{ $t(s.kind === 'now' ? 'ui.quests.now' : `quest.kind.${s.kind}`) }}</h2>
      <ul>
        <li v-for="q in s.list" :key="q.id" :class="[q.kind, { done: q.done }]">
          <div class="quest" :data-test="`quest-${q.id}`">
            <Icon :name="q.done ? 'check' : q.state === 'scroll' ? 'flag' : 'scroll'" />
            <span class="quest-text">
              <small v-if="q.tribute">{{ $t('quest.reward', { n: full(q.tribute) }) }}</small>
              <b>{{ $t(q.title) }}</b>
              <span v-if="!q.done">{{ spoken(q.state === 'scroll' ? 'quest.scroll' : q.text) }}</span>
            </span>
            <button v-if="q.at && !q.done" class="quest-go" :data-test="`show-${q.id}`" :aria-label="`${$t('ui.quest.show')}: ${$t(q.title)}`" @click="go(q)"><Icon name="target" /><span>{{ $t('ui.quest.show') }}</span></button>
            <button v-if="q.skip" class="quest-go" :data-test="`skip-${q.id}`" @click="$emit('skip')">{{ $t('ui.scene.skip') }}</button>
          </div>
          <ul v-if="waysOf(q).length" class="ways" :class="{ both: q.kind === 'gold' }" :aria-label="$t('ui.quest.ways')"><li v-for="w in waysOf(q)" :key="w.id" :class="[w.id, { taken: q.done && q.kind !== 'gold' }]">
            <p><Icon v-if="q.done && q.kind !== 'gold'" name="check" /><Portrait v-else :who="w.who" /><span>{{ spoken(w.text) }}</span></p>
            <p v-for="(p, i) in q.done ? [] : w.parts" :key="i" class="way-part" :class="{ full: p.progress >= p.goal }"><span>{{ part(p) }}</span><span class="num">{{ countOf(p) }}</span><span class="bar"><i :style="{ width: share(p) }" /></span></p>
          </li></ul>
          <template v-if="!q.done && q.state !== 'scroll'">
            <p v-for="(p, i) in q.parts.filter((x) => x.goal > 1)" :key="i" class="quest-part"><span>{{ part(p) }}</span><span class="bar"><i :style="{ width: share(p) }" /></span><span class="num">{{ countOf(p) }}</span></p>
          </template>
        </li>
      </ul>
      </section>
      <section v-if="all && feats.length" data-test="aims">
        <h2 class="quest-kind aim">{{ $t('ui.aims') }}</h2>
        <ul class="feats"><li v-for="a in feats" :key="a.id" :class="{ done: a.done }" :data-test="`aim-${a.id}`">
          <Icon :name="a.done ? 'check' : 'star'" /><span>{{ $t(`aim.${a.id}`) }}<small v-if="!a.done && a.goal > 1" class="num">{{ full(a.progress) }}/{{ full(a.goal) }}{{ a.what === 'extreme' ? ' %' : '' }}</small></span>
          <span class="num pay" :aria-label="$t('quest.reward', { n: full(a.tribute) })"><Icon name="tribute" />{{ full(a.tribute) }}</span>
          <span v-if="!a.done && a.goal > 1" class="bar"><i :style="{ width: share(a) }" /></span>
        </li></ul>
      </section>
      <section v-if="trifles.length" data-test="trifles">
        <h2 class="quest-kind trifle">{{ $t('ui.trifles') }}<small class="num">{{ $t('ui.trifles.of', { n: found, all: trifles.length }) }}</small></h2>
        <ul class="trifles"><li v-for="t in trifles" :key="t.land + t.id" :class="{ found: t.way }">
          <picture v-if="t.way"><source type="image/avif" :srcset="`${base}ui/trifles/${t.land}-${t.id}.avif`"><img :src="`${base}ui/trifles/${t.land}-${t.id}.webp`" alt="" width="240" height="240" loading="lazy" decoding="async"></picture>
          <i v-else role="img" :aria-label="$t('ui.trifles.open')" />
          <p v-if="t.way">{{ spoken(t.line) }}</p>
        </li></ul>
        <p v-if="found === trifles.length" class="note" data-test="crown">{{ $t('ui.trifles.all') }}</p>
      </section>
      <p v-if="!list.length && !rivals.length" class="note">{{ $t(aimless ? 'ui.quests.free' : 'ui.quests.none') }}</p>
      <button v-if="quests.length > main.length || aims.length" data-test="quests-all" :aria-pressed="all" @click="all = !all">{{ $t('ui.quests.all', { n: done }) }}</button>
      <i class="quest-more" aria-hidden="true" />
    </div>
  </section>
</template>
