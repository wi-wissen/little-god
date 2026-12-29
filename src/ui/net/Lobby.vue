<script>
import { botsOf, hasFoes, placesIn } from '../../net/options.js';
import Icon from '../art/Icon.vue';
import Beast from './Beast.vue';
import GodDot from './GodDot.vue';
import Invite from './Invite.vue';
import Land from './Land.vue';
import MySeat from './MySeat.vue';
import { colourOf, nameOf } from './gods.js';

/** Errors after which trying the same once more makes sense */
const AGAIN = ['busy', 'pow', 'message', 'state'];

/** Before the game: who sits where, on which land, and who is ready. Also the way in (opening, entering, coming back) and what went wrong there. */
export default {
  name: 'Lobby',
  components: { GodDot, Beast, Icon, Invite, Land, MySeat },
  props: { table: { type: Object, required: true }, view: { type: Object, required: true } },
  emits: ['leave', 'retry'],
  computed: {
    state() { return this.view.state; },
    me() { return this.state.seats.find((s) => s.seat === this.state.seat && s.seat >= 0); },
    host() { return this.state.host === this.state.seat; },
    free() { return Math.max(0, placesIn(this.state.setup) - (this.world ? this.people : this.state.seats.length)); },
    /** What the host says about a world of his own */
    world() { return this.state.setup.world; },
    /** One cannot be ready for a world that is not here */
    waiting() { return !!this.world && this.state.world?.phase !== 'here'; },
    people() { return this.state.seats.filter((s) => s.kind === 'human').length; },
    foes() { return this.state.seats.length < 2 || (this.world && !this.world.free) || hasFoes(this.state.seats); },
    /** Nobody to play with yet: the thing to do is to invite somebody */
    alone() { return !!this.free && (this.world ? this.people : this.state.seats.length) < 2; },
    missing() { return this.state.seats.filter((s) => !s.ready && s !== this.me); },
    hint() {
      const { state, me, missing } = this, names = (list) => list.map(nameOf).join(', '), lost = state.seats.filter((s) => !s.here);
      if (this.view.changed) return this.$t('net.changed');
      if (this.waiting) return this.$t(state.world?.phase === 'failed' ? 'net.world.failed' : 'net.world.wait');
      if (this.world && this.people < 2) return this.$t(botsOf(state.setup) ? 'net.world.alone' : 'net.world.alone.all');
      if (state.seats.length < 2) return this.$t(this.host ? 'net.alone' : 'net.alone.guest');
      if (lost.length) return this.$t('net.lost', { who: names(lost) });
      return me.ready ? this.$t('net.missing', { who: names(missing) }) : this.$t('net.ready.ask');
    },
    entering() { const { state } = this; return state.phase === 'game' ? 'net.back' : state.room ? 'net.back' : this.view.hosting ? 'net.opening' : 'net.entering'; },
    /** Wrong word from the server for a mild error in the lobby */
    mild() { const { error } = this.state; return ['full', 'busy', 'seat'].includes(error) ? `net.err.lobby.${error}` : ''; },
    canRetry() { return AGAIN.includes(this.state.error); },
  },
  /** The button that led here is gone: keyboard and screen reader go on at the top of the lobby */
  mounted() { this.$refs.title.focus({ preventScroll: true }); },
  methods: {
    colourOf, nameOf,
    status(s) { return this.$t(s.kind === 'computer' ? 'net.computer' : !s.here ? 'net.line.lost' : s.ready ? 'net.is.ready' : 'net.is.choosing'); },
    mine(data) { this.table.session?.mine(data); },
    setup(data) { this.table.session?.setup(data); },
    reload() { location.reload(); },
  },
};
</script>

<template>
  <section class="lobby" :aria-label="$t('net.title')" data-test="lobby">
    <header><h2 ref="title" tabindex="-1">{{ $t('net.title') }}</h2><button v-if="state.phase !== 'over'" data-test="lobby-leave" @click="$emit('leave')">{{ $t('net.leave') }}</button></header>
    <div v-if="state.phase === 'over'" class="lobby-over" role="alert" :data-test="`net-error-${state.error || 'gone'}`">
      <p>{{ $t(`net.err.${state.error || 'gone'}`) }}</p>
      <div class="row"><button v-if="state.error === 'version'" class="key-main" data-test="net-reload" @click="reload">{{ $t('net.reload') }}</button><button v-if="canRetry" class="key-main" data-test="net-retry" @click="$emit('retry')">{{ $t('net.retry') }}</button><button :class="{ 'key-main': !canRetry && state.error !== 'version' }" data-test="net-home" @click="$emit('leave')">{{ $t('menu.quit') }}</button></div>
    </div>
    <template v-else>
      <p v-if="state.hold?.why === 'line'" class="line-lost" role="status" data-test="lobby-line">{{ $t(state.room ? 'net.hold.line' : 'net.reaching') }}</p>
      <p v-if="(state.phase !== 'lobby' || !me) && (state.room || !state.hold)" class="loading" role="status" data-test="lobby-wait">{{ $t(entering) }}<small v-if="state.working" data-test="lobby-working">{{ $t('net.working') }}</small></p>
      <template v-if="state.phase === 'lobby' && me">
        <div class="lobby-parts">
          <div>
            <Invite v-if="free" :room="state.room" :first="alone" />
            <section class="who" :aria-label="$t('net.seats')"><h3>{{ $t('net.seats') }}</h3>
            <ul class="seats" data-test="seats">
              <li v-for="s in state.seats" :key="s.god" :class="{ ready: s.ready, off: !s.here }" :data-test="`seat-${s.god}`">
                <GodDot v-if="world" :seat="s" :among="state.seats" /><i v-else class="seat-face"><Beast :who="s.species" :style="{ '--god': colourOf(s) }" /><GodDot :seat="{ ...s, team: 0 }" :among="state.seats" /></i>
                <span><b>{{ nameOf(s) }}</b><small>{{ s === me ? `${$t('net.is.you')} · ` : '' }}{{ s.seat >= 0 && s.seat === state.host ? `${$t('net.is.host')} · ` : '' }}{{ status(s) }}</small></span>
                <i v-if="s.ready || !s.here" class="seat-mark" aria-hidden="true"><Icon :name="s.here ? 'check' : 'net_away'" /></i>
              </li>
              <li v-if="free" class="free-seat">{{ $t(world ? (free === 1 ? 'net.world.free.one' : 'net.world.free') : free === 1 ? 'net.free.one' : 'net.free', { n: free }) }}</li>
            </ul>
            <p v-if="!foes" class="note" data-test="no-foes">{{ $t(world ? 'net.world.nofoes' : 'net.nofoes') }}</p></section>
          </div>
          <div>
            <MySeat :seat="me" :seats="state.seats" :given="!!world" @choose="mine" />
            <Land :state="state" :host="host" :table="table" @choose="setup" />
          </div>
        </div>
        <footer>
          <p role="status" data-test="lobby-hint">{{ mild ? $t(mild) : hint }}</p>
          <button class="ready-button" :class="{ 'key-main': !me.ready && !alone }" data-test="ready" :disabled="waiting && !me.ready" :aria-pressed="me.ready" @click="table.ready(!me.ready)"><Icon v-if="me.ready" name="check" />{{ $t(me.ready ? 'net.ready.on' : 'net.ready') }}</button>
        </footer>
      </template>
    </template>
  </section>
</template>
