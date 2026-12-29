<script>
import { LIMITS } from '../../sim/editor/world.js';
import { SHARE, fileName, packWorld } from '../../sim/editor/share.js';
import Glyph from './Glyph.vue';

/** Give the world away: picture, name, a few words, a file. */
export default {
  name: 'SharePanel',
  components: { Glyph },
  props: { world: { type: Object, required: true }, /** () => { state, picture }: the world as it is now and the promise of its picture */ take: { type: Function, required: true } },
  emits: ['change', 'close'],
  data: () => ({ author: '', image: '', most: { name: LIMITS.name, about: LIMITS.about, author: SHARE.author }, made: null }),
  async mounted() {
    const picture = await this.take().picture;
    this.picture = picture;
    if (picture) this.image = URL.createObjectURL(new Blob([picture], { type: 'image/jpeg' }));
  },
  beforeUnmount() { if (this.image) URL.revokeObjectURL(this.image); },
  methods: {
    save() {
      const bytes = packWorld(this.take(false).state, { author: this.author, picture: this.picture ?? null }), a = document.createElement('a'), url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
      Object.assign(a, { href: url, download: fileName(this.world.name) });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      this.made = { name: a.download, kb: Math.max(1, Math.round(bytes.length / 1000)) };
    },
  },
};
</script>

<template>
  <div class="ed-start" data-test="ed-share" @keydown.esc.stop="$emit('close')">
    <form class="ed-sheet panel ed-share" role="dialog" aria-modal="true" :aria-label="$t('share.title')" @submit.prevent="save">
      <header><h1>{{ $t('share.title') }}</h1><button type="button" class="square" :aria-label="$t('editor.close')" @click="$emit('close')"><Glyph name="close" /></button></header>
      <div class="ed-card">
        <img v-if="image" :src="image" :alt="$t('share.picture')"><div v-else class="ed-noimage"><Glyph name="worlds" /></div>
        <div class="ed-words">
          <label><span>{{ $t('editor.worldName') }}</span><input :value="world.name" :maxlength="most.name" :placeholder="$t('editor.unnamed')" data-test="share-name" @change="$emit('change', { name: $event.target.value.trim() })"></label>
          <label><span>{{ $t('share.about') }}</span><textarea :value="world.about" rows="3" :maxlength="most.about" :placeholder="$t('share.about.hint')" data-test="share-about" @change="$emit('change', { about: $event.target.value.trim() })" /></label>
          <label><span>{{ $t('share.author') }}</span><input v-model.trim="author" :maxlength="most.author" :placeholder="$t('share.author.hint')" data-test="share-author"></label>
        </div>
      </div>
      <p class="note">{{ $t('share.text') }}</p>
      <div class="row"><button class="bronze ed-wide" data-test="share-save"><Glyph name="share" />{{ $t('share.save') }}</button></div>
      <p v-if="made" role="status" class="ed-made" data-test="share-made"><Glyph name="ok" />{{ $t('share.made', made) }}</p>
    </form>
  </div>
</template>
