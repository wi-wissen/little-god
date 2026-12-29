<script>
import Modal from './Modal.vue';

export default {
  name: 'PauseMenu', components: { Modal },
  /** saves: false in games that are not kept (a world tried out in the editor, a shared game) */
  props: { next: { type: String, default: '' }, saves: { type: Boolean, default: true } }, emits: ['resume', 'settings', 'save', 'load', 'look', 'next', 'quit'],
};
</script>

<template>
  <Modal :heading="$t('hud.pause')" class="pause" data-test="pause-menu" @close="$emit('resume')">
    <button class="bronze" data-test="resume" @click="$emit('resume')">{{ $t('hud.resume') }}</button>
    <button v-if="next" data-test="pause-next" @click="$emit('next')">{{ $t('result.next') }}</button>
    <button v-if="saves" data-test="save" @click="$emit('save')">{{ $t('menu.save') }}</button>
    <button data-test="load" @click="$emit('load')">{{ $t('menu.load') }}</button>
    <button data-test="pause-settings" @click="$emit('settings')">{{ $t('menu.settings') }}</button>
    <button data-test="look" @click="$emit('look')">{{ $t('menu.look') }}</button>
    <button data-test="quit" @click="$emit('quit')">{{ $t('menu.quit') }}</button>
  </Modal>
</template>
