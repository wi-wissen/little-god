<script>
import { Comment, defineAsyncComponent } from 'vue';
import { BRAND } from '../../brand.js';
import { LANGS, setLang } from '../../i18n/index.js';
import ChooseCreature from './ChooseCreature.vue';
import { landName } from '../format.js';
import { DAY } from '../../sim/fixed.js';
import { settings } from '../settings.js';
import '../../key/buttons.css';
import Journey from './Journey.vue';
import FreePlay from './FreePlay.vue';
import Modal from './Modal.vue';
import SaveSlots from './SaveSlots.vue';
import SettingsPanel from './SettingsPanel.vue';
import { loadedTier, pickQuality } from '../../render/quality.js';
import KeyScene from './KeyScene.vue';

/** The world editor is a page of its own (main.js) */
const EDITOR = true;

export default {
  name: 'StartMenu',
  components: { EnterCode: defineAsyncComponent(() => import('../net/EnterCode.vue')), ChooseCreature, FreePlay, Journey, Modal, SaveSlots, SettingsPanel, KeyScene },
  props: { error: { type: String, default: '' }, loading: { type: Boolean, default: false }, saves: { type: Array, default: () => [] }, journey: { type: Object, default: () => ({}) }, store: { type: Object, default: null },
    /** A server is known; a running game with others can be entered again; key of a short word at the top */ together: { type: Boolean, default: false }, rejoin: { type: Boolean, default: false }, notice: { type: String, default: '' } },
  emits: ['play', 'load', 'again', 'host', 'join', 'rejoin', 'changed'],
  data: () => ({ brand: BRAND, base: import.meta.env?.BASE_URL ?? './', langs: LANGS, editor: EDITOR, Comment, window: '', free: null, /** The short entrance; any key or touch ends it */ opening: !settings.calm }),
  computed: {
    /** Newest game that can be read */
    latest() { return this.saves.find((s) => !s.broken); },
    day() { return Math.floor(this.latest.tick / DAY) + 1; },
    /** Nothing but the entries: they stand in the picture without a panel */
    plain() { return !this.window || !['choose', 'free', 'code'].includes(this.window); },
  },
  watch: { /** Back from a window the keyboard stands where it was */ window(now, was) { if (now && !was) this.from = document.activeElement?.dataset.test; else if (!now && this.from) this.$nextTick(() => this.$el.querySelector?.(`[data-test="${this.from}"]`)?.focus({ preventScroll: true })); }, loading(on) { if (on) this.$refs.scene.leave(); else this.$refs.scene?.back(); } },
  mounted() { this.timer = setTimeout(this.open, 1500); for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, this.open, { once: true }); },
  beforeUnmount() { clearTimeout(this.timer); for (const type of ['pointerdown', 'keydown']) window.removeEventListener(type, this.open); },
  methods: { landName, setLang, open() { this.opening = false; },
    /** What was fetched for the menu belongs to the old level of graphics, see render/quality.js */
    closeSettings() { this.window = ''; if (loadedTier() && pickQuality().tier !== loadedTier()) location.reload(); } },
};
</script>

<template>
  <main class="title" :class="{ opening, 'is-loading': loading }">
    <KeyScene ref="scene" />
    <!-- the drawn logo says one name; under another name the name is written -->
    <h1 :class="{ drawn: brand.name === brand.drawn }"><img v-if="brand.name === brand.drawn" :src="`${base}brand/logo.svg`" alt="" width="1192" height="770"><span :class="{ sr: brand.name === brand.drawn }">{{ brand.name }}</span></h1>
    <div v-if="loading" class="title-wait"><p role="status" class="loading ribbon">{{ $t('menu.loading') }}</p></div>
    <div v-else-if="$slots.default?.().some((n) => n.type !== Comment)" class="title-box sheet">
      <p v-if="error" role="alert">{{ error }}</p><p v-if="notice" class="title-note" role="status" data-test="title-note">{{ $t(notice) }}</p>
      <slot />
    </div>
    <div v-else-if="!plain" class="title-box sheet">
      <p v-if="error" role="alert">{{ error }}</p><p v-if="notice" class="title-note" role="status" data-test="title-note">{{ $t(notice) }}</p>
      <EnterCode v-if="window === 'code'" @back="window = ''" @join="window = ''; $emit('join', $event)" />
      <ChooseCreature v-else-if="window === 'choose'" @back="window = free ? 'free' : ''" @begin="$emit('play', { ...$event, free })" />
      <FreePlay v-else @back="window = ''" @choose="free = $event; window = 'choose'" />
    </div>
    <template v-else>
      <p class="tagline ribbon">{{ $tr(brand.tagline) }}</p>
      <div class="title-says"><p v-if="error" role="alert">{{ error }}</p><p v-if="notice" class="title-note" role="status" data-test="title-note">{{ $t(notice) }}</p></div>
      <div class="boards">
        <button v-if="together && rejoin" class="key-main" data-test="rejoin" @click="$emit('rejoin')">{{ $t('menu.rejoin') }}</button>
        <button v-if="latest" :class="together && rejoin ? 'key-board' : 'key-main'" data-test="continue" @click="$emit('load', latest.slot)">{{ $t('menu.continue') }}<small>{{ landName(latest.land) }}, {{ $t('ui.day', { n: day }) }}</small></button>
        <button :class="latest || (together && rejoin) ? 'key-board' : 'key-main'" data-test="play" @click="free = null; window = 'choose'">{{ $t(latest ? 'menu.new' : 'menu.play') }}</button>
        <button class="key-board" data-test="free-play" @click="window = 'free'">{{ $t('menu.free') }}</button>
        <button v-if="together" class="key-board" data-test="together" @click="$emit('host')">{{ $t('menu.together') }}</button>
        <button v-if="Object.keys(journey).length" class="key-board" data-test="journey-open" @click="window = 'journey'">{{ $t('menu.journey') }}</button>
        <button v-if="saves.length" class="key-board" data-test="load" @click="window = 'load'">{{ $t('menu.saves') }}</button>
      </div>
      <div class="edge">
        <button v-if="together" data-test="enter-code-open" @click="window = 'code'">{{ $t('menu.code') }}</button>
        <a v-if="editor" class="to-editor" :href="`./?editor=1&lang=${$i18n.lang}`" data-test="build-worlds">{{ $t('menu.build') }}</a>
        <!-- without a game there is still a file or another device to bring one from -->
        <button v-if="!saves.length && store" data-test="load" @click="window = 'load'">{{ $t('save.import') }}</button>
        <button data-test="settings" @click="window = 'settings'">{{ $t('menu.settings') }}</button>
        <!-- long words where there is room, short ones on phones; readers always hear the long ones -->
        <button data-test="about" :aria-label="$t('menu.about')" @click="window = 'about'"><span class="long">{{ $t('menu.about') }}</span><span class="short">{{ $t('menu.about.short') }}</span></button>
        <div role="group" :aria-label="$t('menu.language')"><button v-for="l in langs" :key="l" :lang="l" :aria-pressed="$i18n.lang === l" :aria-label="$t(`menu.lang.${l}`)" @click="setLang(l)"><span class="long">{{ $t(`menu.lang.${l}`) }}</span><span class="short">{{ l.toUpperCase() }}</span></button></div>
      </div>
    </template>
    <SaveSlots v-if="window === 'load' && !loading" mode="load" :saves="saves" :store="store" @changed="$emit('changed')" @close="window = ''" @pick="window = ''; $emit('load', $event)" />
    <Journey v-if="window === 'journey' && !loading" :journey="journey" @close="window = ''" @again="window = ''; $emit('again', $event)" />
    <SettingsPanel v-if="window === 'settings'" @close="closeSettings" />
    <Modal v-if="window === 'about'" :heading="$t('menu.about')" @close="window = ''">
      <p>{{ $t('menu.about.text', { name: brand.name }) }}</p><p class="note">{{ $t('menu.about.note') }}</p>
      <button class="bronze" @click="window = ''">{{ $t('menu.done') }}</button>
    </Modal>
  </main>
</template>
