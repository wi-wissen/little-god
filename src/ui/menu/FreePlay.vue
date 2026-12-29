<script>
import { DEFAULT_PEOPLE as PEOPLE, PEOPLES } from '../../sim/data/peoples.js';
const MINDS = Object.keys(PEOPLE), MOST = 3;
/** The simulation takes their place in this list */
const SIZES = ['small', 'medium', 'large'];
const dice = () => 1 + Math.floor(Math.random() * 999_999);

/** Free play: a random land and the rivals in it. Emits the options of the land 'skirmish'. */
export default {
  name: 'FreePlay',
  emits: ['choose', 'back'],
  data: () => ({ defaults: PEOPLE, peoples: PEOPLES, people: PEOPLES[0], minds: MINDS, sizes: SIZES, size: 'medium', resources: 'normal', villages: 2, seed: dice(), rivals: [{ mind: 'warlike', skill: 1 }] }),
  methods: {
    count(n) { this.rivals = Array.from({ length: Math.min(MOST, n) }, (_, i) => this.rivals[i] ?? { mind: MINDS[i % MINDS.length], skill: 1 }); },
    shuffle() { this.seed = dice(); },
    go() {
      const seed = Math.max(1, Math.min(2 ** 31 - 1, Math.floor(Number(this.seed)) || 1));
      this.$emit('choose', { seed, people: this.people, size: SIZES.indexOf(this.size), rivals: this.rivals.map((r) => ({ ...r, people: r.people ?? PEOPLE[r.mind] })), villages: this.villages, resources: this.resources });
    },
  },
};
</script>

<template>
  <form class="free" data-test="free" @submit.prevent="go">
    <h2>{{ $t('menu.free') }}</h2>
    <p class="note">{{ $t('skirmish.aim') }}</p>
    <label class="choice"><span>{{ $t('net.people') }}</span><select v-model="people" data-test="free-people"><option v-for="p in peoples" :key="p" :value="p">{{ $t(`net.people.${p}`) }}</option></select></label>
    <div v-for="[key, values] in [['size', sizes], ['resources', ['poor', 'normal', 'rich']], ['villages', [0, 1, 2, 3, 4]]]" :key="key" class="choice" role="group" :aria-label="$t(`menu.free.${key}`)">
      <span>{{ $t(`menu.free.${key}`) }}</span><div><button v-for="v in values" :key="v" type="button" :aria-pressed="$data[key] === v" :data-test="`free-${key}-${v}`" @click="$data[key] = v">{{ key === 'villages' ? v : $t(`menu.free.${v}`) }}</button></div>
    </div>
    <div class="choice" role="group" :aria-label="$t('menu.free.rivals')"><span>{{ $t('menu.free.rivals') }}</span><div><button v-for="n in 3" :key="n" type="button" :aria-pressed="rivals.length === n" :data-test="`free-rivals-${n}`" @click="count(n)">{{ n }}</button></div></div>
    <div v-for="(r, i) in rivals" :key="i" class="rival">
      <select class="rival-people" :value="r.people ?? defaults[r.mind]" :aria-label="$t('net.people')" :data-test="`free-people-${i}`" @change="r.people = $event.target.value"><option v-for="p in peoples" :key="p" :value="p">{{ $t(`net.people.${p}`) }}</option></select>
      <select v-model="r.mind" :aria-label="$t('menu.free.mind')" :data-test="`free-mind-${i}`"><option v-for="m in minds" :key="m" :value="m">{{ $t(`menu.mind.${m}`) }}</option></select>
      <select v-model.number="r.skill" :aria-label="$t('menu.free.skill')" :data-test="`free-skill-${i}`"><option v-for="s in 3" :key="s" :value="s - 1">{{ $t(`menu.skill.${s - 1}`) }}</option></select>
      <p class="note">{{ $t(`mind.${r.mind}.desc`) }}</p>
    </div>
    <label class="name"><span>{{ $t('menu.free.seed') }}</span><input v-model="seed" inputmode="numeric" maxlength="10" data-test="free-seed"><button type="button" @click="shuffle">{{ $t('menu.free.shuffle') }}</button></label>
    <div class="row"><button type="button" @click="$emit('back')">{{ $t('menu.back') }}</button><button class="key-main" data-test="free-next">{{ $t('menu.free.next') }}</button></div>
  </form>
</template>
