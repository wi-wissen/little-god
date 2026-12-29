<script>
import { device } from '../words.js';
import { inviteTo, showCode } from './address.js';
import { qrOf, qrPath } from './qr.js';

/** How the others find the room: link, code to read out, square for the camera. */
export default {
  name: 'Invite',
  props: { room: { type: String, required: true }, page: { type: String, default: undefined }, /** Inviting is the thing to do now */ first: { type: Boolean, default: false } },
  data: () => ({ note: '', square: false, device }),
  computed: {
    code() { return showCode(this.room); },
    link() { return inviteTo(this.room, this.page ?? globalThis.location?.href ?? 'http://localhost/'); },
    shares() { return this.device.kind === 'touch' && !!globalThis.navigator?.share; },
    qr() { const m = qrOf(this.link); return m && { size: m.length + 8, path: qrPath(m) }; },
  },
  methods: {
    async share() {
      try { await navigator.share({ title: document.title, text: this.$t('net.share.text'), url: this.link }); } catch (e) { if (/** @type {any} */ (e)?.name !== 'AbortError') await this.copy(); }
    },
    async copy() {
      let ok = false;
      try { await navigator.clipboard.writeText(this.link); ok = true; } catch {
        // Without https there is no clipboard: the old way over a selected field
        const { field } = this.$refs;
        field.select();
        try { ok = document.execCommand('copy'); } catch { /* the field stays selected */ }
      }
      this.note = this.$t(ok ? 'net.copied' : 'net.copy.failed');
    },
  },
};
</script>

<template>
  <section class="invite" :aria-label="$t('net.invite')">
    <p>{{ $t('net.invite.text') }}</p>
    <!-- letter by letter for readers; beside the code, so that copying it by hand brings only the code -->
    <p class="sr">{{ $t('net.code') }}: {{ [...room.toUpperCase()].join(' ') }}</p>
    <p class="room-code" data-test="room-code" aria-hidden="true"><span v-for="(part, i) in code.split(' ')" :key="i">{{ part }}</span></p>
    <div class="row">
      <button v-if="shares" :class="{ bronze: first }" data-test="room-share" @click="share">{{ $t('net.share') }}</button>
      <button :class="{ bronze: first && !shares }" data-test="room-copy" @click="copy">{{ $t('net.copy') }}</button>
      <button v-if="qr" data-test="room-qr" :aria-expanded="square" @click="square = !square">{{ $t('net.qr') }}</button>
    </div>
    <p class="note" role="status">{{ note }}</p>
    <svg v-if="square && qr" class="qr" :viewBox="`-4 -4 ${qr.size} ${qr.size}`" role="img" :aria-label="$t('net.qr.text')" shape-rendering="crispEdges" data-test="qr"><path fill="#fff" :d="`M-4 -4h${qr.size}v${qr.size}h${-qr.size}z`" /><path fill="#000" :d="qr.path" /></svg>
    <input ref="field" class="sr" :value="link" readonly tabindex="-1" aria-hidden="true" data-test="room-link">
  </section>
</template>
