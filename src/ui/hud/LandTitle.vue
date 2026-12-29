<script>
import { has } from '../../i18n/index.js';

/** How long the name of the land stands there (ms), at least so many ticks, because the first pictures of a land may take their time; and up to which tick it has only just begun */
const STAYS = 6000, SEEN = 40, FRESH = 30;

/** A land of the campaign begins: its name and how long the journey has taken so far. It lies over the world for a moment and is in nobody's way. */
export default {
  name: 'LandTitle',
  props: { engine: { type: Object, required: true }, land: { type: String, required: true } },
  data: () => ({ no: 0 }),
  computed: { years() { const key = `l${this.no}.elapsed`; return has(key) ? key : ''; } },
  watch: { land: { immediate: true, handler() { this.begin(); } } },
  beforeUnmount() { clearTimeout(this.timer); },
  methods: {
    begin() {
      const { sim } = this.engine, no = sim.sys.goals?.on ? sim.def.no : 0;
      clearTimeout(this.timer);
      const begun = sim.tick;
      this.no = sim.tick <= FRESH && has(`l${no}.chapter`) ? no : 0;
      if (this.no) this.timer = setTimeout(() => this.end(sim, begun + SEEN), STAYS);
    },
    end(sim, from) { if (this.engine.sim !== sim || sim.tick >= from) this.no = 0; else this.timer = setTimeout(() => this.end(sim, from), 500); },
  },
};
</script>

<template>
  <Transition name="fade"><p v-if="no" class="land-title" role="status" data-test="land-title"><b>{{ $t(`l${no}.chapter`) }}</b><span v-if="years">{{ $t(years) }}</span></p></Transition>
</template>
