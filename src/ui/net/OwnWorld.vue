<script>
import { EXAMPLES } from '../../sim/editor/examples.js';
import { SHARE } from '../../sim/editor/share.js';
import { placesIn } from '../../net/options.js';

/** Examples of the editor that are made for several people */
const TOGETHER = ['star'];

/** The world of somebody's own the room plays in: what it is and whether it is here. The host picks it from this browser or from a file.
 *  Its words are those of whoever made it: plain text, nothing else. */
export default {
  name: 'OwnWorld',
  props: { state: { type: Object, required: true }, host: { type: Boolean, default: false }, table: { type: Object, required: true } },
  data: () => ({ examples: TOGETHER, /** @type {any[]} */ list: [], /** The list has been read */ read: false, error: '', busy: false }),
  computed: {
    offer() { return this.state.setup.world; },
    world() { return this.state.world ?? { phase: 'coming', part: 0 }; },
    places() { return placesIn(this.state.setup); },
  },
  async mounted() { if (!this.host) return; this.list = await this.table.worlds.list(); this.read = true; },
  methods: {
    named(w) { return w.name || this.$t('editor.unnamed'); },
    /** Reading takes a moment; the button says so first */
    async take(get) {
      if (this.busy) return;
      this.error = ''; this.busy = true;
      try {
        await this.$nextTick(); await new Promise((ok) => { setTimeout(ok, 30); });
        const humans = this.state.seats.filter((s) => s.kind === 'human').length, places = this.table.bring(await get(), humans);
        if (places < humans) this.error = 'crowd';
      } catch (e) { if (e?.name !== 'WorldError') console.error(e); this.error = e?.name === 'WorldError' ? e.code : 'damaged'; }
      this.busy = false;
    },
    pick(id) { return this.take(() => this.table.worlds.read(id)); },
    example(id) { return this.take(() => EXAMPLES[id]({ name: this.$t(`${id}.name`), about: this.$t(`${id}.about`) })); },
    async file(e) {
      const [f] = e.target.files; e.target.value = '';
      if (f) await this.take(async () => { if (f.size > SHARE.file) throw Object.assign(new Error('large'), { name: 'WorldError', code: 'large' }); return this.table.unpack(new Uint8Array(await f.arrayBuffer())); });
    },
  },
};
</script>

<template>
  <div class="own-world" data-test="own-world">
    <div v-if="offer" class="world-card" data-test="world-card">
      <template v-if="world.phase === 'here'">
        <b class="world-name" data-test="world-name"><bdi>{{ named(world) }}</bdi></b>
        <small v-if="world.author"><bdi>{{ $t('share.by', { name: world.author }) }}</bdi></small>
        <p v-if="world.about" class="world-about" tabindex="0">{{ world.about }}</p>
      </template>
      <b v-else class="world-name">{{ $t('net.world.own') }}</b>
      <div v-if="world.phase === 'coming'" role="status" data-test="world-coming">
        <span>{{ $t(world.slow ? 'net.world.slow' : 'net.world.coming') }}</span>
        <progress max="100" :value="world.part" :aria-label="$t('net.world.coming')" />
      </div>
      <p v-else-if="world.phase === 'failed'" class="world-wrong" role="alert" data-test="world-failed">{{ $t(`net.world.failed.${world.code}`) }}</p>
      <p>{{ $t('net.world.places', { n: places }) }}{{ offer.story ? ` ${$t('net.world.story')}` : '' }}</p>
    </div>
    <template v-if="host">
      <p v-if="error" class="world-wrong" role="alert" data-test="world-error">{{ $t(`net.world.err.${error}`) }}</p>
      <p v-if="busy" role="status" class="note">{{ $t('net.world.reading') }}</p>
      <p v-else-if="read && !list.length && !offer && !error" class="note" data-test="world-none">{{ $t('net.world.none') }}</p>
      <ul v-if="list.length" class="world-list" :aria-label="$t('editor.mine')"><li v-for="w in list" :key="w.id"><button :disabled="busy" data-test="world-pick" @click="pick(w.id)"><bdi>{{ named(w) }}</bdi></button></li></ul>
      <ul class="world-list" :aria-label="$t('editor.start.examples')"><li v-for="e in examples" :key="e"><button :disabled="busy" :data-test="`world-example-${e}`" @click="example(e)">{{ $t(`${e}.name`) }}<small>{{ $t(`editor.start.${e}.text`) }}</small></button></li></ul>
      <label class="world-file"><span>{{ $t('share.open') }}</span><input type="file" accept=".littlegod" :disabled="busy" data-test="world-file" @change="file"></label>
    </template>
  </div>
</template>
