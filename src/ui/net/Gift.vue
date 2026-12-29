<script>
import { GIVE } from '../../sim/data/rival.js';
import Icon from '../art/Icon.vue';
import { full } from '../format.js';

const AMOUNTS = [50, 200, 500, 2000].filter((n) => n >= GIVE.least && n <= GIVE.most);
/** How often it is looked whether the gift is possible, and how long "on its way" stands there, ms */
const LOOK_MS = 500, SENT_MS = 2500;

/** Something from the own stores for an ally. */
export default {
  name: 'Gift',
  components: { Icon },
  props: { engine: { type: Object, required: true }, to: { type: Number, required: true } },
  data: () => ({ kinds: ['food', 'wood', 'ore'], amounts: AMOUNTS, res: 'food', amount: AMOUNTS[1], code: null, sent: false }),
  watch: { res: 'look', amount: 'look' },
  created() { this.look(); },
  mounted() { this.timer = setInterval(this.look, LOOK_MS); },
  beforeUnmount() { clearInterval(this.timer); clearTimeout(this.over); },
  methods: {
    full,
    order() { return { to: this.to, res: this.res, amount: this.amount }; },
    look() { const { sim, god } = this.engine; this.code = sim.check({ type: 'give', god, ...this.order() }); },
    give() {
      this.look();
      if (this.code || this.sent) return;
      this.engine.command('give', this.order());
      this.sent = true;
      this.over = setTimeout(() => { this.sent = false; this.look(); }, SENT_MS);
    },
  },
};
</script>

<template>
  <div class="gift" role="group" :aria-label="$t('net.give')" data-test="gift">
    <div class="pick"><button v-for="k in kinds" :key="k" :aria-pressed="res === k" :aria-label="$t(`ui.${k}`)" :title="$t(`ui.${k}`)" :data-test="`gift-${k}`" @click="res = k"><Icon :name="k" /></button></div>
    <div class="pick"><button v-for="n in amounts" :key="n" class="num" :aria-pressed="amount === n" :data-test="`gift-${n}`" @click="amount = n">{{ full(n) }}</button></div>
    <button class="wide" data-test="gift-send" :aria-disabled="!!code || sent" @click="give"><Icon name="net_gift" />{{ $t('net.give') }}</button>
    <p v-if="sent || code" class="note" role="status">{{ $t(sent ? 'net.give.sent' : code) }}</p>
  </div>
</template>
