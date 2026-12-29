<script>
import Icon from '../art/Icon.vue';

/** Greetings that look like a sign the interface has already */
const SAME = { wave: 'hand', thanks: 'hp' };
const LEAVES = [[13, 21, -62], [19.5, 23, 28], [16.5, 14.5, -62], [23, 16.5, 28], [24.5, 6.5, -18]];

/** What a greeting looks like in the interface: solid, on the same grid as ui/art/bodies.js. (The lines over a hand in the world: net/greetArt.js.) */
export default { name: 'GreetSign', components: { Icon }, props: { of: { type: String, required: true } }, data: () => ({ SAME, LEAVES }) };
</script>

<template>
  <Icon v-if="SAME[of]" :name="SAME[of]" />
  <svg v-else class="icon body" viewBox="0 0 32 32" aria-hidden="true">
    <template v-if="of === 'help'"><circle class="a" cx="16" cy="16" r="14" /><path class="n" d="M13.6 7h4.8l-.9 11.5h-3z" /><circle class="n" cx="16" cy="23" r="2.4" /></template>
    <template v-else-if="of === 'peace'"><path class="as" d="M5 29C11 23 18 15 23 8" stroke-width="2.6" /><ellipse v-for="[x, y, turn] in LEAVES" :key="x" class="a" :cx="x" :cy="y" rx="5.6" ry="2.9" :transform="`rotate(${turn} ${x} ${y})`" /></template>
    <template v-else-if="of === 'attack'"><path v-for="turn in [0, 1]" :key="turn" class="a" d="M3 3l5.5 1.2L21 16.7l2.3-2.3 2 2-2.9 2.9 5.6 5.6a2.2 2.2 0 0 1-3.1 3.1l-5.6-5.6-2.9 2.9-2-2 2.3-2.3L4.2 8.5z" :transform="turn ? 'matrix(-1 0 0 1 32 0)' : undefined" /></template>
    <template v-else><circle class="a" cx="26" cy="15.5" r="4.6" /><path class="as" d="M20.5 11.5C15 8.5 10.5 10 9.5 16" stroke-width="7" /><path class="as" d="M9 17.5L7.5 28.5M11 17.5l3.5 11M18 13l.5 8" stroke-width="3.6" /></template>
  </svg>
</template>
