<script>
import { PORTRAITS } from './portraits.js';
import { STRANGER, pictureOf } from './tones.js';
import './painted.css';

/** A new picture has this long to arrive before the old one goes, so that nobody speaks with the face of another; then the drawn head has to wait: it looks
 *  like somebody else, too, and only helps where no picture comes. Then the old one has faded away (ms) */
const WAIT = 180, LATE = 5000, FADE = 320;

/** Head of a speaker: drawn, or painted for the gods and advisors as soon as the picture has loaded. */
export default {
  name: 'Portrait',
  props: { who: { type: String, required: true }, tone: { type: String, default: 'calm' }, dark: { type: Boolean, default: false } },
  /** Pictures on top of each other, the newest last */
  data: () => ({ pictures: [], late: false }),
  computed: { 
    /** Worlds of players have speakers with names of their own. */
    head() { return Object.hasOwn(PORTRAITS, this.who) ? this.who : STRANGER; },
    art() { return PORTRAITS[this.head]; },
    src() { return pictureOf(this.head, this.tone); },
  },
  watch: { src: 'load' },
  mounted() { this.load(); },
  beforeUnmount() { this.wanted = null; clearTimeout(this.timer); },
  methods: {
    load() {
      const { src } = this;
      clearTimeout(this.timer);
      this.wanted = null; this.late = false;
      if (!src) { this.pictures = []; return; }
      const img = this.wanted = new Image();
      this.timer = setTimeout(() => { this.pictures = []; this.timer = setTimeout(() => { this.late = true; }, LATE); }, WAIT);
      img.src = src;
      img.decode().then(() => {
        if (this.wanted !== img) return;
        clearTimeout(this.timer);
        this.pictures = [...this.pictures.filter((p) => p !== src).slice(-1), src];
        this.timer = setTimeout(() => { this.pictures = [src]; }, FADE);
      }, () => { if (this.wanted === img) this.late = true; });
    },
  },
};
</script>

<!-- the drawn heads are constants of this game, nothing from outside -->
<template>
  <span v-if="src" class="portrait painted" :class="{ dark }" aria-hidden="true"><svg v-show="late" viewBox="0 0 64 64" v-html="art" /><img v-for="p in pictures" :key="p" :src="p" alt="" draggable="false"></span>
  <svg v-else class="portrait" viewBox="0 0 64 64" aria-hidden="true" v-html="art" />
</template>
