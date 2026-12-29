<script>
import { RISE } from '../../key/rise.js';
import '../../key/rise.css';

/** The island that rises out of the sea while something is loaded, the same as on the first page of the game (site/play.html) */
export default { name: 'Rising', data: () => ({ html: RISE }) };
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- our own markup, no text of anybody -->
  <span class="rising" aria-hidden="true" v-html="html" />
</template>
