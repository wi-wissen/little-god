<script>
import { LANGS, setLang } from '../../i18n/index.js';
import { HAND_OPTIONS, SKIN } from '../../render/handLook.js';
import { loadedTier, pickQuality, TIERS } from '../../render/quality.js';
import { setHand, setCalm, setDev, setFigures, setFlashes, setQuality, setQuiet, settings, setType, setLevel, setVolume, TYPE_SIZES } from '../settings.js';
import { setSide, side, SIDES } from '../side.js';
import CameraWays from './CameraWays.vue';
import KeyList from './KeyList.vue';
import Modal from './Modal.vue';

export default {
  name: 'SettingsPanel',
  components: { CameraWays, KeyList, Modal },
  /** anew: the running game can be shown with another level at once */
  props: { engine: { type: Object, default: null }, anew: { type: Boolean, default: false } },
  emits: ['close', 'anew'],
  data: () => ({ settings, handOptions: HAND_OPTIONS, skin: SKIN, langs: LANGS, tiers: ['', ...TIERS], sizes: TYPE_SIZES, side, sides: SIDES }),
  computed: {
    /** Is another level chosen than the one on the screen? */
    other() { const { quality } = this.settings; return !!this.engine && !!loadedTier() && (quality || pickQuality().tier) !== loadedTier(); },
  },
  methods: { setHand, setDev, setLang, setQuality, setCalm, setFigures, setFlashes, setQuiet, setSide, setType, setLevel, setVolume },
};
</script>

<template>
  <Modal :heading="$t('menu.settings')" @close="$emit('close')">
    <h3>{{ $t('menu.language') }}</h3>
    <div class="row" role="group" :aria-label="$t('menu.language')">
      <button v-for="l in langs" :key="l" :aria-pressed="$i18n.lang === l" :data-test="`set-lang-${l}`" @click="setLang(l)">{{ $t(`menu.lang.${l}`) }}</button>
    </div>
    <h3>{{ $t('menu.side') }}</h3>
    <div class="row pairs" role="group" :aria-label="$t('menu.side')">
      <button v-for="s in sides" :key="s" :aria-pressed="side.choice === s" :data-test="`side-${s}`" @click="setSide(s)">{{ $t(`menu.side.${s}`) }}</button>
    </div>
    <label class="switch"><input type="checkbox" role="switch" :checked="settings.quiet" data-test="quiet" @change="setQuiet($event.target.checked)"><span><b>{{ $t('menu.quiet') }}</b><small>{{ $t('menu.quiet.text') }}</small></span></label>
    <h3>{{ $t('menu.hand') }}</h3>
    <div v-for="(choices, name) in handOptions" :key="name" class="hand-options" :class="{ surfaces: name === 'surface' }" role="group" :aria-label="$t('menu.hand.' + name)">
      <button v-for="item in choices" :key="item" :aria-pressed="settings.hand[name] === item" :data-test="'hand-' + item"
        :aria-label="$t('menu.hand.' + item)" :title="$t('menu.hand.' + item)" @click="setHand(name, item)">
        <span v-if="skin[item]" class="tone" :style="{ backgroundColor: '#' + skin[item].toString(16) }"></span>
        <template v-else>{{ $t('menu.hand.' + item) }}</template>
      </button>
    </div>
    <small>{{ $t('menu.hand.hint') }}</small>
    <h3>{{ $t('menu.quality') }}</h3>
    <div class="row pairs" role="group" :aria-label="$t('menu.quality')">
      <button v-for="q in tiers" :key="q" :aria-pressed="settings.quality === q" :data-test="`quality-${q || 'auto'}`" @click="setQuality(q)">{{ $t(`menu.quality.${q || 'auto'}`) }}</button>
    </div>
    <template v-if="other"><button v-if="anew" class="bronze" data-test="quality-now" @click="$emit('anew')">{{ $t('menu.quality.now') }}</button><p class="note">{{ $t(anew ? 'menu.quality.now.text' : 'menu.quality.note') }}</p></template>
    <label class="switch"><input type="checkbox" role="switch" :checked="settings.calm" data-test="calm" @change="setCalm($event.target.checked, engine)"><span><b>{{ $t('menu.calm') }}</b><small>{{ $t('menu.calm.text') }}</small></span></label>
    <label class="switch"><input type="checkbox" role="switch" :checked="settings.flashes" data-test="flashes" @change="setFlashes($event.target.checked)"><span><b>{{ $t('menu.flashes') }}</b><small>{{ $t('menu.flashes.text') }}</small></span></label>
    <label class="switch"><input type="checkbox" role="switch" :checked="settings.figures" data-test="figures" @change="setFigures($event.target.checked)"><span><b>{{ $t('menu.figures') }}</b><small>{{ $t('menu.figures.text') }}</small></span></label>
    <h3>{{ $t('menu.type') }}</h3>
    <div class="row" role="group" :aria-label="$t('menu.type')">
      <button v-for="n in sizes" :key="n" :aria-pressed="settings.type === n" :data-test="`type-${n}`" @click="setType(n)">{{ n }} %</button>
    </div>
    <label class="volume"><b>{{ $t('menu.volume') }}</b><output class="num">{{ settings.volume }} %</output><input type="range" min="0" max="100" step="5" :value="settings.volume" data-test="volume" @input="setVolume($event.target.value)"><small>{{ $t('menu.volume.text') }}</small></label>
    <label v-for="k in ['music', 'dialogue', 'nature', 'effects', 'creatures', 'interface']" :key="k" class="volume">
      <b>{{ $t('menu.audio.' + k) }}</b><output class="num">{{ settings.levels[k] }} %</output>
      <input type="range" min="0" max="100" step="5" :value="settings.levels[k]" :data-test="'volume-' + k" @input="setLevel(k, $event.target.value)">
    </label>
    <label class="switch"><input type="checkbox" role="switch" :checked="settings.dev" data-test="dev" @change="setDev($event.target.checked)"><span><b>{{ $t('menu.dev') }}</b><small>{{ $t('menu.dev.text') }}</small></span></label>
    <CameraWays />
    <KeyList />
    <button class="bronze" data-test="settings-close" @click="$emit('close')">{{ $t('menu.done') }}</button>
  </Modal>
</template>

<style scoped>
.hand-options { display: flex; flex-wrap: wrap; gap: 8px; }
.hand-options button { flex: 1 1 46%; min-width: 44px; min-height: 46px; padding: 5px 6px; overflow-wrap: anywhere; }
.surfaces { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); }
.surfaces button { grid-column: span 5; }
@media (max-width: 460px) { .surfaces button { grid-column: span 10; } }
.surfaces button:has(.tone) { grid-column: span 2; }
.tone { display: block; width: 26px; height: 26px; border-radius: 50%; margin: auto; box-shadow: 0 0 0 1px currentColor; }
</style>
