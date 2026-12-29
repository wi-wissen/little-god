<script>
import { BRAND } from '../../brand.js';
import { AGAIN, AUTO, SLOTS } from '../../game/saves.js';
import { MAX_BYTES, SaveError } from '../../game/saveFile.js';
import { CloudError, account } from '../../net/account.js';
import { SAVE_VERSION, canRead } from '../../sim/saveVersion.js';
import { DAY } from '../../sim/fixed.js';
import { full, landName } from '../format.js';

/** Saved games on the server: the same places as in the browser, side by side. What differs is never replaced without a question. */
export default {
  name: 'CloudSaves',
  props: { store: { type: Object, required: true }, saves: { type: Array, required: true } },
  emits: ['changed', 'back'],
  data: () => ({ loaded: false, able: true, signed: false, cloud: [], days: 0, keys: 0, others: 0, synced: {}, busy: '', note: '', bad: false, ask: '', sure: '', leaving: false }),
  computed: {
    rows() {
      return [AUTO, AGAIN, ...SLOTS].map((slot) => ({ slot, here: this.saves.find((s) => s.slot === slot && !s.broken), there: this.cloud.find((c) => c.slot === slot) }))
        .filter((r) => r.here || r.there).map((r) => ({ ...r, same: !!r.here && this.known(r) && this.synced[r.slot].at === r.here.at }));
    },
  },
  created() { this.account = account(); },
  mounted() { this.able = this.account.able; this.signed = this.account.signed; if (this.signed) this.run('', () => this.refresh()); },
  methods: {
    name(slot) { return this.$t(/\d/.test(slot) ? 'menu.slot' : `menu.slot.${slot}`, { n: slot }); },
    date(at, time = true) { return new Date(at).toLocaleString(this.$i18n.lang === 'de' ? 'de-DE' : 'en-GB', { dateStyle: 'medium', ...(time ? { timeStyle: 'short' } : {}) }); },
    text(h) { return `${landName(h.land)}, ${this.$t('save.about', { day: Math.floor(h.tick / DAY) + 1, people: h.people })}, ${this.date(h.at)}`; },
    until(c) { return this.$t('cloud.until', { size: full(Math.max(0.1, Math.round(c.bytes / 1e5) / 10)), date: this.date(c.expiresAt, false) }); },
    readable: (c) => canRead(c.version),
    unread: (c) => (c.version > SAVE_VERSION ? 'cloud.newer' : 'cloud.unread'),
    /** Is the game on the server the one this browser saw last? */
    known({ slot, there }) { return !!there && this.synced[slot]?.rev === there.rev; },
    say(key, bad = false, params = {}) { this.note = this.$t(key, params); this.bad = bad; },
    /** One thing at a time; every fault ends in a sentence. */
    async run(busy, work) {
      if (this.busy) return;
      this.busy = busy || 'cloud.busy'; this.note = '';
      try { await work(); } catch (e) {
        const known = e instanceof SaveError ? `save.bad.${e.code}` : `cloud.err.${e.code ?? 'server'}`;
        if (!e.code) console.warn('Server', e);
        this.say(known, true, { game: BRAND.name });
        if (e.code === 'gone') await this.refresh().catch(() => {});
      }
      this.signed = this.account.signed;
      if (!this.signed) { this.cloud = []; this.ask = this.sure = ''; this.leaving = false; }
      this.busy = '';
    },
    async refresh() {
      const { games, days, keys, others } = await this.account.list();
      this.synced = await this.store.synced();
      this.cloud = games; this.loaded = true; this.days = days; this.keys = keys; this.others = others;
    },
    enter(how) { return this.run(how === 'make' ? 'cloud.busy.make' : '', async () => { await this.account[how](); this.signed = true; await this.refresh(); }); },

    // ---------- up and down ----------

    remember(slot, rev, at) { const all = { ...this.synced }; if (rev === null) delete all[slot]; else all[slot] = { rev, at }; this.synced = all; return this.store.setSynced(all); },
    up(r, sure = false) {
      if (r.there && !this.known(r) && !sure) { this.ask = r.slot; return null; }
      return this.run('', async () => {
        const box = await this.store.take(r.slot);
        if (!box) { this.say('save.lost', true); return; }
        const body = JSON.stringify({ version: box.version, head: box.head, data: box.data });
        if (new Blob([body]).size > MAX_BYTES) throw new CloudError('size');
        const rev = await this.account.put(r.slot, body, r.there?.rev ?? null);
        if (rev === null) { await this.refresh(); this.ask = r.slot; return; } // another device was faster
        await this.remember(r.slot, rev, box.head.at);
        this.ask = '';
        await this.refresh();
        this.say('cloud.done.up');
      });
    },
    down(r, sure = false) {
      // Nothing is lost if the game here is the one that came from the server or went there
      if (r.here && this.synced[r.slot]?.at !== r.here.at && r.here.at !== r.there.at && !sure) { this.ask = r.slot; return null; }
      return this.run('save.checking', async () => {
        const { box, rev } = await this.account.get(r.slot);
        if (!await this.store.put(r.slot, box)) { this.say('menu.saveFailed', true); return; }
        await this.remember(r.slot, rev, box.head.at);
        this.ask = '';
        this.$emit('changed');
        await this.refresh();
        this.say('cloud.done.down');
      });
    },
    drop(r) {
      if (this.sure !== r.slot) { this.sure = r.slot; return null; }
      this.sure = '';
      return this.run('', async () => { await this.account.drop(r.slot, r.there.rev); await this.remember(r.slot, null); this.ask = ''; await this.refresh(); this.say('cloud.done.drop'); });
    },

    // ---------- account ----------

    more() { return this.run('', async () => { await this.account.more(); await this.refresh(); this.say('cloud.done.key'); }); },
    out() { return this.run('', async () => { await this.account.out(); this.say('cloud.done.out'); }); },
    remove() { return this.run('', async () => { await this.account.remove(); await this.store.setSynced({}); this.synced = {}; this.say('cloud.done.gone'); }); },
  },
};
</script>

<template>
  <section class="cloud" data-test="cloud">
    <template v-if="!signed">
      <p>{{ $t('cloud.what') }}</p>
      <p class="note">{{ $t('cloud.warn') }}</p>
      <template v-if="able">
        <button class="bronze" :disabled="!!busy" data-test="cloud-make" @click="enter('make')">{{ $t('cloud.make') }}</button>
        <button :disabled="!!busy" data-test="cloud-login" @click="enter('login')">{{ $t('cloud.login') }}</button>
      </template>
      <p v-else role="alert">{{ $t('cloud.unsupported') }}</p>
    </template>
    <template v-else>
      <p v-if="!rows.length && !busy && loaded">{{ $t('cloud.none') }}</p>
      <article v-for="r in rows" :key="r.slot" class="pair" :data-test="`cloud-${r.slot}`">
        <h3>{{ name(r.slot) }}<small v-if="r.same">{{ $t('cloud.same') }}</small></h3>
        <dl>
          <dt>{{ $t('cloud.here') }}</dt><dd data-test="cloud-here">{{ r.here ? text(r.here) : $t('cloud.empty') }}</dd>
          <dt>{{ $t('cloud.there') }}</dt><dd data-test="cloud-there"><template v-if="r.there">{{ text(r.there) }}<small>{{ until(r.there) }}</small><small v-if="!readable(r.there)" class="lacking">{{ $t(unread(r.there)) }}</small></template><template v-else>{{ $t('cloud.empty') }}</template></dd>
        </dl>
        <div v-if="ask === r.slot && r.here && r.there" class="both" data-test="cloud-both">
          <p>{{ $t('cloud.both') }}</p>
          <button :disabled="!!busy" data-test="both-here" @click="up(r, true)">{{ $t('cloud.both.here', { date: date(r.here.at) }) }}</button>
          <button :disabled="!!busy || !readable(r.there)" data-test="both-there" @click="down(r, true)">{{ $t('cloud.both.there', { date: date(r.there.at) }) }}</button>
          <button :disabled="!!busy" data-test="both-none" @click="ask = ''">{{ $t('save.cancel') }}</button>
        </div>
        <div v-else class="row">
          <button v-if="r.here && !r.same" :disabled="!!busy" data-test="up" @click="up(r)">{{ $t('cloud.up') }}</button>
          <button v-if="r.there && !r.same" :disabled="!!busy || !readable(r.there)" data-test="down" @click="down(r)">{{ $t('cloud.down') }}</button>
          <button v-if="r.there" :class="{ danger: sure === r.slot }" :disabled="!!busy" data-test="drop" @click="drop(r)">{{ $t(sure === r.slot ? 'cloud.drop.sure' : 'cloud.drop') }}</button>
        </div>
      </article>
      <p v-if="days" class="note">{{ $t('cloud.keep', { days }) }} {{ $t('cloud.warn') }}</p>
    </template>
    <p v-if="busy || note" :role="bad && !busy ? 'alert' : 'status'" class="said" :class="{ lacking: bad && !busy }" data-test="cloud-note">{{ busy ? $t(busy) : note }}</p>
    <details v-if="signed" class="keys">
      <summary data-test="cloud-account">{{ $t('cloud.account') }}</summary>
      <div class="cloud">
        <p v-if="keys">{{ $t('cloud.keys', { n: keys }) }}</p>
        <button :disabled="!!busy" data-test="cloud-more" @click="more">{{ $t('cloud.key.more') }}</button>
        <p class="note">{{ $t('cloud.key.text') }}</p>
        <button :disabled="!!busy" data-test="cloud-out" @click="out">{{ $t('cloud.out') }}</button>
        <button v-if="!leaving" :disabled="!!busy" data-test="cloud-delete" @click="leaving = true">{{ $t('cloud.delete') }}</button>
        <div v-else class="both">
          <p>{{ $t('cloud.delete.sure') }}<b v-if="others"> {{ $t('cloud.delete.others', { n: others }) }}</b></p>
          <button class="danger" :disabled="!!busy" data-test="cloud-delete-yes" @click="remove">{{ $t('cloud.delete.yes') }}</button>
          <button :disabled="!!busy" data-test="cloud-delete-no" @click="leaving = false">{{ $t('save.cancel') }}</button>
        </div>
      </div>
    </details>
    <button :disabled="!!busy" data-test="cloud-back" @click="$emit('back')">{{ $t('cloud.back') }}</button>
  </section>
</template>
