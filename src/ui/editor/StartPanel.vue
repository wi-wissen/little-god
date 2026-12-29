<script>
import { markRaw } from 'vue';
import { EXAMPLES } from '../../sim/editor/examples.js';
import { STARTS } from '../../sim/editor/starts.js';
import { SHARE, unpackWorld } from '../../sim/editor/share.js';
import Glyph from './Glyph.vue';

const OWN = 3, dice = () => 1 + Math.floor(Math.random() * 999_999);
/** What to begin with: worlds of one's own, a new island, an example, a file from somebody else, one of our lands. */
export default {
  name: 'StartPanel',
  components: { Glyph },
  props: { worlds: { type: Array, required: true }, note: { type: String, default: '' }, back: Boolean },
  emits: ['open', 'begin', 'remove', 'close', 'add'],
  data: () => ({ lands: STARTS.slice(OWN), examples: Object.keys(EXAMPLES), seed: dice(), size: 1, villages: 2, sure: '', /** World out of a file that waits for a yes: { state, author, image } */ guest: null, refused: '' }),
  beforeUnmount() { this.forget(); },
  methods: {
    /** Read a file, show what it says about itself. Nothing is taken over before the player says so. */
    async read(e) {
      const [file] = e.target.files;
      this.forget(); this.refused = '';
      if (!file) return;
      try {
        if (file.size > SHARE.file) { this.refused = 'large'; return; }
        const { state, author, picture } = unpackWorld(new Uint8Array(await file.arrayBuffer()));
        this.guest = { state: markRaw(state), author, image: picture ? URL.createObjectURL(new Blob([picture], { type: 'image/jpeg' })) : '' };
        this.$nextTick(() => this.$refs.guest?.scrollIntoView({ block: 'nearest' }));
      } catch (err) { this.refused = err.name === 'WorldError' ? err.code : 'damaged'; } finally { e.target.value = ''; }
    },
    forget() { if (this.guest?.image) URL.revokeObjectURL(this.guest.image); this.guest = null; },
    accept() { const { state } = this.guest; this.forget(); this.$emit('add', state); },
    shuffle() { this.seed = dice(); },
    chance() { this.$emit('begin', 'chance', { seed: Math.max(1, Math.min(0x7fffffff, Math.floor(Number(this.seed)) || 1)), options: { size: this.size, villages: this.villages } }); },
    drop(id) { if (this.sure === id) this.$emit('remove', id); this.sure = this.sure === id ? '' : id; },
    day(at) { return new Date(at).toLocaleString(this.$i18n.lang === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); },
  },
};
</script>

<template>
  <div class="ed-start" data-test="ed-start">
    <div class="ed-sheet panel">
      <header><h1>{{ $t('editor.title') }}</h1><a class="ed-link" data-test="ed-to-game" :href="`./?lang=${$i18n.lang}`">{{ $t('editor.toGame') }}</a><button v-if="back" class="square" data-test="ed-start-close" :aria-label="$t('editor.close')" @click="$emit('close')"><Glyph name="close" /></button></header>
      <p v-if="note" class="lacking" role="alert">{{ note }}</p>
      <section v-if="guest" ref="guest" class="ed-guest" data-test="ed-guest">
        <h2>{{ $t('share.arrived') }}</h2>
        <div class="ed-card"><img v-if="guest.image" :src="guest.image" :alt="$t('share.picture')"><div v-else class="ed-noimage"><Glyph name="worlds" /></div>
          <div class="ed-words"><b class="ed-title">{{ guest.state.world.name || $t('editor.unnamed') }}</b><p v-if="guest.author">{{ $t('share.by', { name: guest.author }) }}</p><p class="ed-about">{{ guest.state.world.about || $t('share.noAbout') }}</p></div></div>
        <div class="row"><button class="bronze" data-test="ed-accept" @click="accept">{{ $t('share.accept') }}</button><button @click="forget">{{ $t('share.no') }}</button></div>
      </section>
      <p v-if="refused" class="lacking" role="alert" data-test="ed-refused">{{ $t(`share.err.${refused}`) }}</p>
      <section v-if="worlds.length">
        <h2>{{ $t('editor.mine') }}</h2>
        <ul class="ed-worlds">
          <li v-for="w in worlds" :key="w.id"><button class="ed-world" data-test="ed-world" @click="$emit('open', w.id)"><b>{{ w.name || $t('editor.unnamed') }}</b><small>{{ day(w.at) }}</small></button><button :class="{ danger: sure === w.id }" :aria-label="$t(sure === w.id ? 'editor.removeSure' : 'editor.remove')" @click="drop(w.id)"><template v-if="sure === w.id">{{ $t('editor.removeSure') }}</template><Glyph v-else name="trash" /></button></li>
        </ul>
      </section>
      <section>
        <h2>{{ $t('editor.new') }}</h2>
        <div class="ed-new">
          <button :class="{ bronze: !guest }" data-test="ed-new-island" @click="$emit('begin', 'island')"><b>{{ $t('editor.start.island') }}</b><small>{{ $t('editor.start.island.text') }}</small></button>
          <button data-test="ed-new-sea" @click="$emit('begin', 'sea')"><b>{{ $t('editor.start.sea') }}</b><small>{{ $t('editor.start.sea.text') }}</small></button>
          <label class="ed-file"><b>{{ $t('share.open') }}</b><small>{{ $t('share.open.text') }}</small><input type="file" accept=".littlegod" data-test="ed-file" @change="read"></label>
        </div>
      </section>
      <section>
        <h2>{{ $t('editor.start.examples') }}</h2>
        <div class="ed-new">
          <button v-for="e in examples" :key="e" :data-test="`ed-new-${e}`" @click="$emit('begin', e)"><b>{{ $t(`${e}.name`) }}</b><small>{{ $t(`editor.start.${e}.text`) }}</small></button>
        </div>
      </section>
      <form @submit.prevent="chance">
        <h2>{{ $t('editor.start.chance') }}</h2>
        <div class="ed-chance">
          <div class="ed-sizes" role="group" :aria-label="$t('skirmish.size')"><button v-for="s in 3" :key="s" type="button" :aria-pressed="size === s - 1" @click="size = s - 1">{{ $t(`skirmish.size.${s - 1}`) }}</button></div>
          <label>{{ $t('skirmish.villages') }}<select v-model.number="villages"><option v-for="n in 5" :key="n" :value="n - 1">{{ n - 1 }}</option></select></label>
          <label>{{ $t('skirmish.seed') }}<input v-model="seed" inputmode="numeric" maxlength="10"></label>
          <button type="button" class="square" :aria-label="$t('editor.dice')" @click="shuffle"><Glyph name="dice" /></button>
          <button class="ed-make" data-test="ed-new-chance">{{ $t('skirmish.start') }}</button>
        </div>
      </form>
      <section>
        <h2>{{ $t('editor.start.lands') }}</h2>
        <p class="note">{{ $t('editor.start.lands.text') }}</p>
        <div class="ed-lands"><button v-for="l in lands" :key="l" :data-test="`ed-new-${l}`" @click="$emit('begin', l)">{{ $t(`land.${l}`) }}</button></div>
      </section>
    </div>
  </div>
</template>
