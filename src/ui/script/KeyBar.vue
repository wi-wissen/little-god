<script>
const KEYS = [
  { label: '⇥', name: 'indent', indent: 1 }, { label: '⇤', name: 'outdent', indent: -1 }, { label: '⇡', name: 'up', move: -1 }, { label: '⇣', name: 'down', move: 1 },
  { label: '" "', text: '""', back: 1 }, { label: '( )', text: '()', back: 1 }, { label: '[ ]', text: '[]', back: 1 }, { label: ',', text: ', ' }, { label: '=', text: '=' }, { label: '>=', text: ' >= ' }, { label: '==', text: ' == ' }, { label: '_', text: '_' }, { label: ':', text: ':' }, { label: '#', text: '# ' },
];
/** Signs that are hard to find on a screen keyboard, and moving lines */
export default { name: 'KeyBar', emits: ['press'], data: () => ({ keys: KEYS }) };
</script>

<template>
  <!-- The text field keeps the focus, otherwise the screen keyboard would go away -->
  <div class="ce-keys" role="toolbar" :aria-label="$t('code.keys')" @pointerdown.prevent @mousedown.prevent><button v-for="k in keys" :key="k.label" :aria-label="k.name ? $t(`code.key.${k.name}`) : k.label" :data-test="k.name ? `key-${k.name}` : null" @click="$emit('press', k)">{{ k.label }}</button></div>
</template>
