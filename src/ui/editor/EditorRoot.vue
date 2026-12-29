<script>
import { nextTick } from 'vue';
import App from '../App.vue';
import { stumblesOf } from '../../game/stumble.js';
import Glyph from './Glyph.vue';
import Stumble from './Stumble.vue';
import WorldEditor from './WorldEditor.vue';
import { desk } from './worlds.js';
import './editor.css';

const LOOK_MS = 300;
/** Editor and game in turns. The game is the whole App: it finds the world to try in the address, like every land that is called by hand.
 *  The address itself stays that of the editor, so a reload never leads into a world that only this page knows. */
export default {
  name: 'EditorRoot',
  components: { App, Glyph, Stumble, WorldEditor },
  /** errors: mistakes of the story in the world on trial; told: how many of them have been put away */
  data: () => ({ trying: false, errors: [], told: 0 }),
  beforeUnmount() { clearInterval(this.timer); },
  methods: {
    async go({ land, seed, story }) {
      const home = location.href, url = new URL(home);
      url.searchParams.set('land', land); url.searchParams.set('seed', seed); if (story) url.searchParams.set('story', '1'); else url.searchParams.delete('story');
      history.replaceState(null, '', url);
      this.errors = []; this.told = 0;
      if (desk.open) desk.open.trial = null;
      this.trying = true;
      await nextTick();
      history.replaceState(null, '', home);
      // Leaving the game by its own menu leads back here, too
      let seen = false;
      this.timer = setInterval(() => { if (window.game) { seen = true; this.look(); } else if (seen) this.back(); }, LOOK_MS);
    },
    look() { const { sim } = window.game, now = sim ? stumblesOf(sim) : []; if (now.length !== this.errors.length) this.errors = now; },
    /** To the line of the script that failed */
    toLine(error) { if (desk.open) Object.assign(desk.open, { part: 'story', trial: { error, story: desk.open.history.world.story } }); this.back(); },
    async back() {
      clearInterval(this.timer);
      const renderer = window.game?.world.renderer;
      this.trying = false; window.game = null;
      await nextTick();
      // Browsers keep only a few pictures at a time, and trying is done often
      renderer?.forceContextLoss();
    },
  },
};
</script>

<template>
  <WorldEditor v-if="!trying" @try="go" />
  <template v-else><App /><button class="panel ed-back" data-test="ed-back" @click="back()"><Glyph name="left" />{{ $t('editor.back') }}</button><Stumble v-if="errors.length > told" :errors="errors" @go="toLine" @close="told = errors.length" /></template>
</template>
