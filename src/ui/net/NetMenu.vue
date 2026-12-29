<script>
import Modal from '../menu/Modal.vue';
import { rememberFocus } from './focus.js';

/** The menu of a game played together: the world goes on behind it, a pause is for everybody and there are only a few. */
export default {
  name: 'NetMenu',
  components: { Modal },
  props: { state: { type: Object, required: true }, leaving: { type: Boolean, default: false } },
  emits: ['close', 'pause', 'settings', 'quit'],
  data() { return { sure: this.leaving }; },
  beforeMount() { this.giveBack = rememberFocus(); },
  mounted() { this.focus(); },
  updated() { this.focus(); },
  unmounted() { this.giveBack(); },
  computed: { paused() { return this.state.hold?.why === 'pause'; }, mine() { return this.state.hold?.seat === this.state.seat; } },
  methods: {
    /** The pause has the focus; before leaving, the way back has the focus */
    focus() { const want = this.sure ? 'stay' : 'pause'; if (this.focused === want) return; this.focused = want; (this.$refs[want] ?? this.$refs.resume)?.focus?.(); },
    pause(on) { this.$emit('pause', on); this.$emit('close'); },
  },
};
</script>

<template>
  <Modal :heading="$t(sure ? 'net.quit.sure' : 'hud.menu')" class="pause" data-test="net-menu" @close="$emit('close')">
    <template v-if="sure">
      <p>{{ $t('net.quit.text') }}</p>
      <button ref="stay" class="bronze" data-test="quit-stay" @click="$emit('close')">{{ $t('net.quit.stay') }}</button>
      <button class="danger" data-test="quit-sure" @click="$emit('quit')">{{ $t('net.quit') }}</button>
    </template>
    <template v-else>
      <p v-if="!paused" class="note">{{ $t('net.menu.text') }}</p>
      <button ref="resume" class="bronze" data-test="resume" @click="$emit('close')">{{ $t('hud.resume') }}</button>
      <button v-if="paused && mine" ref="pause" data-test="net-unpause" @click="pause(false)">{{ $t('net.pause.end') }}</button>
      <button v-else-if="!paused" ref="pause" :disabled="!state.pauses" data-test="net-pause" @click="pause(true)">{{ $t(state.pauses ? 'net.pause' : 'net.pause.none') }}<small v-if="state.pauses">{{ $t(state.pauses === 1 ? 'net.pause.left.one' : 'net.pause.left', { n: state.pauses }) }}</small></button>
      <button data-test="pause-settings" @click="$emit('settings')">{{ $t('menu.settings') }}</button>
      <button data-test="quit" @click="sure = true">{{ $t('net.quit') }}</button>
    </template>
  </Modal>
</template>
