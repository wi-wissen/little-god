<script>
import { WEATHER } from '../../sim/data/weather.js';
import { LIMITS, STYLES } from '../../sim/editor/world.js';
import Glyph from './Glyph.vue';

const STRENGTHS = [250, 550, 850];
/** The world as a whole: name, look, snow, weather. */
export default {
  name: 'LandPanel',
  components: { Glyph },
  props: { world: { type: Object, required: true } },
  emits: ['change'],
  data: () => ({ styles: STYLES, kinds: Object.keys(WEATHER.kinds), snows: [0, 8000, 14000, 20000, 30000], most: LIMITS.weather, longest: LIMITS.name, words: LIMITS.about }),
  computed: { snowNow() { return this.snows.includes(this.world.snow) ? this.snows : [...this.snows, this.world.snow].sort((a, b) => a - b); } },
  methods: {
    set(patch) { this.$emit('change', patch); },
    weather(i, patch) { this.set({ weather: this.world.weather.map((w, k) => (k === i ? { ...w, ...patch } : w)) }); },
    drop(i) { this.set({ weather: this.world.weather.filter((_, k) => k !== i) }); },
    more() { this.set({ weather: [...this.world.weather, { kind: this.world.weather.at(-1)?.kind === 'clear' ? 'cloudy' : 'clear', strength: STRENGTHS[0], seconds: 240 }] }); },
    /** Closest of the three strengths */
    level: (v) => STRENGTHS.reduce((a, b, i) => (Math.abs(b - v) < Math.abs(STRENGTHS[a] - v) ? i : a), 0),
    strength: (i) => STRENGTHS[i],
    minutes(s) { const v = Math.round((s / 60) * 10) / 10; return this.$i18n.lang === 'de' ? String(v).replace('.', ',') : String(v); },
    longer(i, by) { const { seconds } = this.world.weather[i]; this.weather(i, { seconds: Math.max(LIMITS.seconds[0], Math.min(LIMITS.seconds[1], seconds + by)) }); },
  },
};
</script>

<template>
  <div class="ed-land">
    <label class="ed-field"><span>{{ $t('editor.worldName') }}</span><input :key="world.name" :value="world.name" :maxlength="longest" data-test="ed-world-name" :placeholder="$t('editor.unnamed')" @change="set({ name: $event.target.value.trim() })" @keydown.enter="$event.target.blur()"></label>
    <label class="ed-about-field"><span>{{ $t('share.about') }}</span><textarea :value="world.about" rows="2" :maxlength="words" :placeholder="$t('share.about.hint')" @change="set({ about: $event.target.value.trim() })" /></label>
    <label class="ed-field"><span>{{ $t('editor.style') }}</span><select :value="world.style" data-test="ed-style" @change="set({ style: $event.target.value })"><option v-for="s in styles" :key="s" :value="s">{{ $t(`editor.style.${s}`) }}</option></select></label>
    <label class="ed-field"><span>{{ $t('editor.snow') }}</span><select :value="world.snow" data-test="ed-snow" @change="set({ snow: Number($event.target.value) })"><option v-for="s in snowNow" :key="s" :value="s">{{ s ? $t('editor.snow.from', { n: Math.round(s / 1000) }) : $t('editor.snow.none') }}</option></select></label>
    <h3>{{ $t('editor.weather') }}</h3>
    <p class="note">{{ $t(world.weather.length ? 'editor.weather.plan' : 'editor.weather.free') }}</p>
    <ol class="ed-weather">
      <li v-for="(w, i) in world.weather" :key="i">
        <select :value="w.kind" :aria-label="$t('editor.weather')" @change="weather(i, { kind: $event.target.value })"><option v-for="k in kinds" :key="k" :value="k">{{ $t(`editor.weather.${k}`) }}</option></select>
        <select :value="level(w.strength)" :aria-label="$t('editor.strength')" @change="weather(i, { strength: strength(Number($event.target.value)) })"><option v-for="s in 3" :key="s" :value="s - 1">{{ $t(`editor.weather.s${s - 1}`) }}</option></select>
        <div class="ed-count"><button class="square" :aria-label="$t('editor.shorter')" @click="longer(i, -60)"><Glyph name="minus" /></button><b class="num">{{ $t('editor.minutes', { n: minutes(w.seconds) }) }}</b><button class="square" :aria-label="$t('editor.longer')" @click="longer(i, 60)"><Glyph name="plus" /></button><button class="square plain" :aria-label="$t('editor.remove')" @click="drop(i)"><Glyph name="trash" /></button></div>
      </li>
    </ol>
    <button v-if="world.weather.length < most" data-test="ed-weather-more" @click="more"><Glyph name="plus" />{{ $t('editor.weather.more') }}</button>
  </div>
</template>
