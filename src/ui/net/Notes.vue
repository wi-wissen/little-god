<script>
import GodDot from './GodDot.vue';
import GreetSign from './GreetSign.vue';
import { byGod, bySeat, clock, nameOf, wishesOf } from './gods.js';

/** What concerns everybody: why the world stands still, who wishes for another speed, greetings, "once more?". */
export default {
  name: 'NetNotes',
  components: { GodDot, GreetSign },
  props: { view: { type: Object, required: true }, time: { type: Function, default: () => performance.now() } },
  emits: ['speed', 'pause', 'accept'],
  data() { return { now: this.time() }; },
  mounted() { this.timer = setInterval(() => { this.now = this.time(); }, 250); },
  beforeUnmount() { clearInterval(this.timer); },
  computed: {
    state() { return this.view.state; },
    /** { text, seat, small, button } or null */
    hold() {
      const { hold: h, seat: own } = this.state, { now } = this;
      if (!h) return null;
      const s = bySeat(this.state, h.seat), mine = h.seat === own, who = nameOf(s), left = clock((h.until || now) - now);
      if (h.why === 'line') return { seat: s, text: this.$t('net.hold.line') };
      if (h.why === 'state') return { seat: s, text: this.$t(mine ? 'net.hold.state.me' : 'net.hold.state', { who }) };
      if (h.why === 'away') return mine ? { seat: s, text: this.$t('net.hold.away.me') } : { seat: s, text: this.$t('net.hold.away', { who }), small: this.$t('net.hold.away.left', { left }), key: 'away' };
      const free = mine || now >= (h.free || 0);
      return { seat: s, text: this.$t(mine ? 'net.hold.pause.me' : 'net.hold.pause', { who }), small: this.$t(free ? 'net.hold.pause.left' : 'net.hold.pause.free', { left: free ? left : clock(h.free - now) }), button: free };
    },
    wishes() {
      const { state } = this, { seats, god } = state;
      return wishesOf(state).map(({ x, who, mine }) => {
        const wait = seats.filter((s) => s.kind === 'human' && s.here && !who.includes(s)).map(nameOf).join(', ');
        return { x, mine, seat: who.find((s) => s.god !== god) ?? who[0], text: mine ? this.$t('net.wish.me', { x, who: wait }) : this.$t(who.length > 1 ? 'net.wish.more' : 'net.wish', { x, who: who.map(nameOf).join(', ') }) };
      });
    },
    greets() { return this.view.greets.map((g) => ({ ...g, seat: byGod(this.state, g.god), who: g.god === this.state.god ? this.$t('net.you.start') : nameOf(byGod(this.state, g.god)) })); },
    host() { const { invite } = this.view; return invite && byGod(this.state, invite.god); },
  },
  methods: { nameOf },
};
</script>

<template>
  <div class="net-notes" data-test="net-notes" role="log" aria-live="polite" :aria-label="$t('net.notes')">
    <div v-if="hold" class="panel net-note hold" :data-test="`hold-${state.hold.why}`">
      <GodDot :seat="hold.seat ?? {}" :among="state.seats" :sign="state.hold.why === 'pause' ? 'pause' : 'net_away'" />
      <p>{{ hold.text }}<small v-if="hold.small" aria-live="off" class="num">{{ hold.small }}</small></p>
      <button v-if="hold.button" class="bronze" data-test="pause-end" @click="$emit('pause', false)">{{ $t('hud.resume') }}</button>
    </div>
    <div v-for="w in wishes" :key="w.x" class="panel net-note" :data-test="`wish-${w.x}`">
      <GodDot :seat="w.seat" :among="state.seats" sign="skip" />
      <p>{{ w.text }}</p>
      <button v-if="w.mine" data-test="wish-back" @click="$emit('speed', state.speed)">{{ $t('net.wish.back') }}</button><button v-else class="bronze" data-test="wish-too" @click="$emit('speed', w.x)">{{ $t('net.wish.too') }}</button>
    </div>
    <div v-if="host" class="panel net-note" data-test="invited"><GodDot :seat="host" :among="state.seats" /><p>{{ $t('net.again.asked', { who: nameOf(host) }) }}</p><button class="bronze" data-test="invited-join" @click="$emit('accept')">{{ $t('net.again.join') }}</button></div>
    <ul class="greets" aria-live="polite"><li v-for="g in greets" :key="g.id" class="panel" data-test="greeting"><GodDot :seat="g.seat" :among="state.seats" /><GreetSign :of="g.key" /><span><b>{{ g.who }}</b>{{ $t(`net.greet.${g.key}.text`) }}</span></li></ul>
  </div>
</template>
