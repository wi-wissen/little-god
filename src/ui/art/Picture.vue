<script>
import { GROUPS } from '../hud/groups.js';
import Icon from './Icon.vue';

const base = import.meta.env?.BASE_URL ?? './';
/** What can be built has a picture */
const DRAWN = new Set(GROUPS.flatMap((g) => g.types ?? []));
/** Pictures that did not come; asked for once */
const missing = new Set();

/** A building as it stands in the world, bright or in the rain: drawn from its model beforehand (scripts/ui/buildings.mjs). Without a picture: its sign. */
export default {
  name: 'Picture', components: { Icon },
  props: { type: { type: String, required: true }, evil: { type: Boolean, default: false } },
  data: () => ({ failed: false }),
  computed: { src() { return `${base}ui/build/${this.type}-${this.evil ? 'evil' : 'good'}.webp`; }, plain() { return !DRAWN.has(this.type) || this.failed || missing.has(this.src); } },
  watch: { src() { this.failed = false; } },
  methods: { fail() { missing.add(this.src); this.failed = true; } },
};
</script>

<template><Icon v-if="plain" :name="type" /><img v-else class="picture" :src="src" alt="" width="320" height="220" decoding="async" draggable="false" @error="fail"></template>
