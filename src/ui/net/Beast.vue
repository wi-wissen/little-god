<script>
import { portrait } from '../../key/beasts.js';

/** Painted creature, the good side: small in a row of the lobby, larger where one chooses. The name stands beside it. */
export default {
  name: 'Beast',
  props: { who: { type: String, required: true } },
  data: () => ({ base: import.meta.env?.BASE_URL ?? './' }),
  methods: { portrait },
};
</script>

<template>
  <picture class="net-beast"><source type="image/avif" :srcset="portrait(base, who, 'good', 'avif')"><img :src="portrait(base, who, 'good', 'webp')" alt="" width="384" height="640" decoding="async" draggable="false"></picture>
</template>
