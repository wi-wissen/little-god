<script>
import { markRaw } from 'vue';
import { BRAND } from '../../brand.js';
import { AGAIN, AUTO, SLOTS } from '../../game/saves.js';
import { fileName, readGame, sendFile } from '../../game/saveFile.js';
import { serverOf } from '../../net/address.js';
import { DAY } from '../../sim/fixed.js';
import Icon from '../art/Icon.vue';
import { landName } from '../format.js';
import Modal from './Modal.vue';

/** Save into one of three places, or load from them and from the automatic one. Every game can leave as a file and come back,
 *  and go to the server if there is one. */
export default {
  name: 'SaveSlots',
  components: { Icon, Modal },
  props: { mode: { type: String, required: true }, saves: { type: Array, required: true }, note: { type: String, default: '' }, store: { type: Object, default: null } },
  emits: ['close', 'pick', 'changed'],
  /** incoming: a game from a file that looks for its place */
  data: () => ({ sure: '', incoming: null, busy: '', said: '', bad: false, cloud: null, server: !!serverOf() }),
  computed: {
    placing() { return this.mode === 'save' || !!this.incoming; },
    /** Nothing to load yet: only the ways to bring a game here, no empty places */
    rows() { return !this.placing && !this.saves.length ? [] : (this.placing ? SLOTS : [AUTO, ...(this.saves.some((s) => s.slot === AGAIN) ? [AGAIN] : []), ...SLOTS]).map((slot) => ({ slot, save: this.saves.find((s) => s.slot === slot) })); },
    heading() { return this.$t(this.cloud ? 'cloud.open' : this.incoming ? 'save.where' : this.mode === 'save' ? 'menu.save' : 'menu.saves'); },
  },
  /** The list may be longer than a low window: what became of the tap must be seen */
  updated() { const word = `${this.busy}|${this.said}|${this.note}`; if (word === this.word) return; this.word = word; this.$refs.answer?.scrollIntoView?.({ block: 'nearest' }); },
  methods: {
    landName,
    name(slot) { return this.$t(/\d/.test(slot) ? 'menu.slot' : `menu.slot.${slot}`, { n: slot }); },
    text(s) { return this.$t('menu.slot.text', { day: Math.floor(s.tick / DAY) + 1, people: s.people, date: new Date(s.at).toLocaleString(this.$i18n.lang === 'de' ? 'de-DE' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' }) }); },
    say(text, bad = false) { this.said = text; this.bad = bad; },
    pick(r) {
      this.said = '';
      if (this.placing && r.save && this.sure !== r.slot) { this.sure = r.slot; return; }
      this.sure = '';
      if (this.incoming) this.place(r.slot); else this.$emit('pick', r.slot);
    },
    async send(slot) {
      const box = await this.store.take(slot);
      if (!box) { this.say(this.$t('save.lost'), true); return; }
      if (await sendFile(box) !== 'cancelled') this.say(this.$t('save.sent', { name: fileName(box) }));
    },
    async open(file) {
      if (!file || this.busy || this.mode !== 'load' || !this.store) return;
      this.busy = 'save.checking'; this.said = ''; this.sure = ''; this.incoming = null;
      try { this.incoming = markRaw(await readGame(file)); } catch (e) { console.warn(e); this.say(this.$t(`save.bad.${e.code ?? 'broken'}`, { game: BRAND.name }), true); }
      this.busy = '';
    },
    /** All of it is loaded only now: without a server nobody ever fetches it. */
    async openCloud() {
      this.busy = 'save.wait'; this.said = '';
      try { this.cloud = markRaw((await import('./CloudSaves.vue')).default); } catch (e) { console.warn(e); this.say(this.$t('save.offline'), true); }
      this.busy = '';
    },
    chosen(e) { const [file] = e.target.files; e.target.value = ''; this.open(file); },
    dropped(e) { if (!this.cloud) this.open(e.dataTransfer?.files[0]); },
    async place(slot) {
      const kept = await this.store.put(slot, this.incoming);
      if (kept) { this.incoming = null; this.store.persist(); }
      this.say(this.$t(kept ? 'save.kept' : 'menu.saveFailed', { n: slot }), !kept);
      this.$emit('changed');
    },
  },
};
</script>

<template>
  <Modal :heading="heading" :data-test="`slots-${mode}`" @close="$emit('close')" @dragover.prevent @drop.prevent="dropped">
    <component :is="cloud" v-if="cloud" :store="store" :saves="saves" @changed="$emit('changed')" @back="cloud = null" />
    <template v-else>
      <p v-if="incoming" data-test="incoming"><b>{{ landName(incoming.head.land) }}</b><br>{{ text(incoming.head) }}</p>
      <div v-for="r in rows" :key="r.slot" class="slot-row">
        <button class="slot" :class="{ danger: sure === r.slot }" :disabled="!!busy || (!placing && (!r.save || r.save.broken))" :data-test="`slot-${r.slot}`" @click="pick(r)">
          <span>{{ name(r.slot) }}</span>
          <b>{{ sure === r.slot ? $t('menu.slot.over') : !r.save ? $t('menu.slot.empty') : r.save.broken ? $t('menu.slot.broken') : landName(r.save.land) }}</b>
          <small v-if="r.save && !r.save.broken">{{ text(r.save) }}</small>
        </button>
        <button v-if="store && !incoming && r.save && !r.save.broken" class="square" :disabled="!!busy" :data-test="`export-${r.slot}`" :aria-label="$t('save.export', { name: name(r.slot) })" :title="$t('save.export', { name: name(r.slot) })" @click="send(r.slot)"><Icon name="toFile" /></button>
      </div>
      <p v-if="busy || said || note" ref="answer" :role="bad && !busy ? 'alert' : 'status'" :class="{ lacking: bad && !busy }" data-test="slots-note">{{ busy ? $t(busy) : said || note }}</p>
      <button v-if="incoming" data-test="incoming-cancel" @click="incoming = null; sure = ''">{{ $t('save.cancel') }}</button>
      <template v-else>
        <template v-if="mode === 'load' && store">
          <!-- the field stays reachable for keys and readers, the label is what is seen -->
          <label class="file" :class="{ off: busy }"><input type="file" accept=".json,application/json" class="sr" :disabled="!!busy" data-test="import" @change="chosen"><Icon name="fromFile" />{{ $t('save.import') }}</label>
          <p class="note drop-hint">{{ $t('save.import.drop') }}</p>
        </template>
        <button v-if="store && server" :disabled="!!busy" data-test="cloud-open" @click="openCloud">{{ $t('cloud.open') }}</button>
        <button class="bronze" data-test="slots-close" @click="$emit('close')">{{ $t('menu.done') }}</button>
      </template>
    </template>
  </Modal>
</template>
