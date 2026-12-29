<script>
import { portrait } from '../../key/beasts.js';

const base = import.meta.env?.BASE_URL ?? './';

/** Face of the own creature, as good or evil as it is: the lion of the logo, for the others their paintings. The lion in between is the one of the logo; every other face is a whole one. */
export default {
  name: 'Face',
  props: { species: { type: String, required: true }, /** −100 … 100 */ align: { type: Number, default: 0 } },
  computed: {
    way() { return this.align > 25 ? 'good' : this.align < -25 ? 'evil' : ''; },
    lion() { return this.species === 'lion' ? `${base}brand/lion${this.way && `-${this.way}`}.svg` : ''; },
    painting() { return portrait(base, this.species, this.align < 0 ? 'evil' : 'good', 'webp'); },
  },
};
</script>

<template>
  <span class="face" :class="{ leo: lion }" aria-hidden="true">
    <img :src="lion || painting" alt="" draggable="false">
  </span>
</template>
