<script>
import { ARMS } from '../../sim/data/army.js';
import Icon from '../art/Icon.vue';
import { buildingName } from '../format.js';
import { hint } from '../../game/hud.js';

/** Pixels a mouse must pull a card before it is a drag; two taps within this time go there (ms) */
const PULL_PX = 10, DOUBLE_MS = 400;

/** The platoons of the player: small cards, and orders for the selected one. */
export default {
  name: 'Troops',
  components: { Icon },
  props: { engine: { type: Object, required: true }, hud: { type: Object, required: true } },
  emits: ['go'],
  data: () => ({ pick: '', sure: false, pull: null }),
  watch: { 'hud.selected'() { this.pick = ''; this.sure = false; } },
  computed: {
    chosen() { return this.hud.troops.find((q) => q.id === this.hud.selected); },
    /** Partners for merging */
    alike() { const { chosen: q } = this; return !!q && q.arm !== 'catapult' && this.hud.troops.some((o) => o.id !== q.id && o.arm === q.arm); },
    text() {
      const { order } = this.hud, { chosen: q } = this;
      if (this.pick) return this.$t(`ui.army.pick.${this.pick}`);
      if (order) return order.code ? this.$t(order.code) : this.$t(`ui.order.${order.order}`, { name: order.type ? buildingName(order.type) : '' }).trim();
      return this.$t(`army.order.${q.state}`);
    },
  },
  methods: {
    icon: (q) => ARMS[q.arm].from,
    label(q) { return `${q.no ? `${this.$t('ui.troop.no', { n: q.no })}, ` : ''}${this.$t(`arm.${q.arm}`)}, ${this.$t('army.men', { n: q.men })}, ${this.$t('army.level', { n: q.level })}, ${this.$t(`army.order.${q.state}`)}`; },
    go(id) { const e = this.engine.sim.get(id); if (e) this.$emit('go', { x: e.x / 1000, z: e.z / 1000 }); },
    tap(q, e) {
      if (this.pulled) { this.pulled = false; return; }
      if (this.pick && this.chosen && q.id !== this.chosen.id) { this.join(this.pick, this.chosen.id, q.id); this.pick = ''; return; }
      const twice = this.last?.id === q.id && e.timeStamp - this.last.t < DOUBLE_MS;
      this.last = { id: q.id, t: e.timeStamp };
      if (twice) { this.hud.selected = q.id; this.go(q.id); } else this.hud.selected = this.hud.selected === q.id ? 0 : q.id;
    },
    /** @param {'mergeTroops'|'link'} type @param {number} target joins or follows @param {number} other */
    join(type, target, other) {
      const { engine } = this, code = engine.sim.check({ type, god: engine.god, target, with: other });
      if (code) { hint(engine, code); return; }
      engine.command(type, { target, with: other });
      if (type === 'mergeTroops') this.hud.selected = other;
    },
    unlink() { this.engine.command('link', { target: this.chosen.id, with: 0 }); },
    disband() { if (!this.sure) { this.sure = true; return; } this.engine.command('disband', { target: this.chosen.id }); this.hud.selected = 0; },

    // ---------- a card pulled onto another one with the mouse; fingers use the button, for them the row scrolls ----------
    down(q, e) { this.pulled = false; if (e.pointerType === 'touch' || e.button) return; this.from = { id: q.id, x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture?.(e.pointerId); },
    move(e) {
      const { from } = this;
      if (!from) return;
      const dx = e.clientX - from.x, dy = e.clientY - from.y;
      if (!this.pull && Math.hypot(dx, dy) < PULL_PX) return;
      this.pulled = true;
      this.pull = { id: from.id, dx, dy, over: this.under(e) };
    },
    under(e) { const id = Number(document.elementsFromPoint(e.clientX, e.clientY).map((n) => n.closest?.('[data-troop]')?.dataset.troop).find((v) => v && Number(v) !== this.from.id)); return id || 0; },
    up() { const { pull: p } = this; this.from = this.pull = null; if (p?.over) this.join('mergeTroops', p.id, p.over); },
    stop() { this.from = this.pull = null; },
  },
};
</script>

<template>
  <section class="troops" :aria-label="$t('army.title')" data-test="troops">
    <div v-if="chosen" class="troop-panel panel">
      <h2><span>{{ $t(`arm.${chosen.arm}`) }}<small>{{ $t('army.level', { n: chosen.level }) }}</small></span><button class="square" data-test="troop-close" :aria-label="$t('ui.close')" @click="hud.selected = 0"><Icon name="close" /></button></h2>
      <p :class="{ lacking: hud.order?.code }" role="status">{{ text }}</p>
      <div class="troop-buttons">
        <button data-test="troop-go" @click="go(chosen.id)"><Icon name="target" /><span>{{ $t('ui.troop.go') }}</span></button>
        <button v-if="chosen.link" data-test="troop-unlink" aria-pressed="true" @click="unlink"><Icon name="link" /><span>{{ $t('ui.troop.unlink') }}</span></button>
        <button v-else-if="hud.troops.length > 1" data-test="troop-link" :aria-pressed="pick === 'link'" @click="pick = pick === 'link' ? '' : 'link'"><Icon name="link" /><span>{{ $t('ui.troop.link') }}</span></button>
        <button v-if="alike" data-test="troop-merge" :aria-pressed="pick === 'mergeTroops'" @click="pick = pick === 'mergeTroops' ? '' : 'mergeTroops'"><Icon name="merge" /><span>{{ $t('ui.troop.merge') }}</span></button>
        <button :class="{ danger: sure }" data-test="troop-disband" :aria-label="sure ? $t('ui.army.sure') : null" @click="disband"><Icon :name="sure ? 'check' : 'need_home'" /><span>{{ $t('ui.troop.disband') }}</span></button>
      </div>
      <p v-if="sure" class="lacking">{{ $t('ui.army.sure') }}</p>
    </div>
    <div class="troop-row">
      <button v-for="q in hud.troops" :key="q.id" class="troop panel" :class="[q.state, { over: pull?.over === q.id, pulled: pull?.id === q.id, partner: pick && q.id !== hud.selected }]" :style="pull?.id === q.id ? { transform: `translate(${pull.dx}px, ${pull.dy}px)` } : null"
        :aria-pressed="q.id === hud.selected" :aria-label="label(q)" :data-troop="q.id" :data-test="`troop-${q.id}`" @click="tap(q, $event)" @pointerdown="down(q, $event)" @pointermove="move" @pointerup="up" @pointercancel="stop">
        <Icon :name="icon(q)" /><b class="num">{{ q.men }}<small v-if="q.state === 'muster'">/{{ q.want }}</small></b>
        <span class="stars">{{ q.level }}</span>
        <span v-if="q.no" class="troop-no num" aria-hidden="true">{{ q.no }}</span>
        <span class="bar" :class="{ low: q.mood < 35 }"><i :style="{ width: `${q.mood}%` }" /></span>
      </button>
    </div>
  </section>
</template>
