<script>
import { nextTick } from 'vue';
import { capOf, changed, learnCaps, resetKeys, setKey, shownKeys, tryKey } from '../../game/keymap.js';
import { capName } from '../capText.js';
import { KEYS } from '../keys.js';
import { device } from '../words.js';

/** What the hand, the fingers and the keys do. A key is changed by tapping it and pressing another one. */
const MOUSE = [['left', 'grab'], ['left', 'pull'], ['right', 'turn'], ['wheel', 'zoom'], ['double', 'fly'], ['sky', 'sky'], ['house', 'copy'], ['rest', 'setAll']];
const TOUCH = [['hold', 'grab'], ['drag', 'pull'], ['pinch', 'zoom'], ['twist', 'turn'], ['tilt', 'tilt'], ['double', 'fly'], ['sky', 'sky'], ['house', 'copy'], ['rest', 'setAll'], ['shake', 'laydown'], ['ways', 'ways']];

export default {
  name: 'KeyList',
  /** waits: action whose new key is awaited; found: a key that belongs to somebody else already; said: { what: row, text } */
  data: () => ({ device, KEYS, waits: '', found: null, said: null }),
  computed: {
    ways() { return this.device.kind === 'touch' ? [['touch', TOUCH], ['mouse', MOUSE]] : [['mouse', MOUSE], ['touch', TOUCH]]; },
    changed,
  },
  mounted() { learnCaps(); },
  beforeUnmount() { this.listen(false); window.removeEventListener('keyup', this.up, true); },
  methods: {
    capOf, capName, shownKeys,
    act(action) { return this.$t(`menu.keys.act.${action}`); },
    caps(action) { return shownKeys(action).map(capName).join(', ') || this.$t('menu.keys.none'); },
    ours(row) { return !!this.waits && this.waits in row.keys; },
    listen(on) { window[on ? 'addEventListener' : 'removeEventListener']('keydown', this.key, true); },
    ask(action) {
      const again = this.waits === action && !this.found;
      this.stop();
      if (again) return;
      this.waits = action;
      this.listen(true);
    },
    stop(said = null) { this.listen(false); this.waits = ''; this.found = null; this.said = said; },
    key(e) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.repeat) return;
      // a button would take the Space that is let go for a click
      this.let = e.code; window.addEventListener('keyup', this.up, true);
      const { waits: action } = this, what = this.rowOf(action);
      if (e.code === 'Escape') { this.stop(); return; }
      const found = tryKey(action, e);
      if (['kept', 'plain', 'held'].includes(found.why)) { this.said = { what, text: this.$t(`menu.keys.${found.why}`) }; return; }
      if (found.why === 'taken') { this.listen(false); this.said = null; this.found = found; nextTick(() => this.$el.querySelector('[data-test="key-swap"]')?.focus()); return; }
      setKey(action, found);
      this.stop({ what, text: this.$t('menu.keys.set', { name: this.act(action), key: this.caps(action) }) });
    },
    up(e) { if (e.code !== this.let) return; e.preventDefault(); e.stopImmediatePropagation(); window.removeEventListener('keyup', this.up, true); },
    rowOf: (action) => KEYS.find((r) => action in r.keys).what,
    /** The key as it is printed, or as it stands in the list */
    foundCap() { const { found } = this; return found.cap || capName(found.at); },
    swap() {
      const { waits: action, found } = this;
      setKey(action, found);
      this.stop({ what: this.rowOf(action), text: this.$t('menu.keys.swapped', { name: this.act(found.by), key: this.caps(found.by) }) });
      this.back(action);
    },
    keep() { const { waits } = this; this.stop(); this.back(waits); },
    back(action) { nextTick(() => this.$el.querySelector(`[data-test="key-${action}"]`)?.focus()); },
    reset() { resetKeys(); this.stop({ what: 'reset', text: this.$t('menu.keys.reset.done') }); },
  },
};
</script>

<template>
  <details class="keys" data-test="keys">
    <summary>{{ $t('menu.keys') }}</summary>
    <template v-for="[kind, list] in ways" :key="kind">
      <h4>{{ $t(`menu.keys.${kind}`) }}</h4>
      <dl><template v-for="[how, what] in list" :key="how + what"><dt>{{ $t(`menu.keys.${kind}.${how}`) }}</dt><dd>{{ $t(`menu.keys.do.${what}`) }}</dd></template></dl>
    </template>
    <h4>{{ $t('menu.keys.board') }}</h4>
    <p class="note">{{ $t('menu.keys.change') }}</p>
    <dl class="board"><template v-for="row in KEYS" :key="row.what">
      <dt>
        <template v-for="(_, action) in row.keys" :key="action"><kbd v-if="row.fixed">{{ caps(action) }}</kbd>
          <button v-else class="key-cap" :aria-pressed="waits === action" :aria-label="$t('menu.keys.button', { name: act(action), key: caps(action) })" :title="act(action)" :data-test="`key-${action}`" @click="ask(action)">{{ waits === action && !found ? $t('menu.keys.wait') : caps(action) }}</button></template>
        <kbd v-if="row.slots">1–9</kbd>
      </dt>
      <dd>{{ $t(`menu.keys.do.${row.what}`) }}
        <div v-if="ours(row) || said?.what === row.what" class="key-ask" data-test="key-ask" role="status">
          <template v-if="ours(row) && found"><p class="told-key">{{ $t('menu.keys.taken', { key: foundCap(), name: act(found.by) }) }}</p></template>
          <p v-else-if="ours(row)"><b>{{ act(waits) }}</b> {{ said ? said.text : $t(row.slots ? 'menu.keys.press.held' : 'menu.keys.press') }} {{ $t('menu.keys.press.stop') }}</p>
          <p v-else>{{ said.text }}</p>
        </div>
        <div v-if="ours(row) && found" class="key-choice"><button class="bronze" data-test="key-swap" @click="swap">{{ $t('menu.keys.swap') }}</button><button data-test="key-keep" @click="keep">{{ $t('menu.keys.keep') }}</button></div>
      </dd>
    </template></dl>
    <button class="key-reset" data-test="keys-reset" :aria-disabled="!changed" @click="changed && reset()">{{ $t('menu.keys.reset') }}</button>
    <p v-if="said?.what === 'reset'" class="note" role="status">{{ said.text }}</p>
  </details>
</template>
