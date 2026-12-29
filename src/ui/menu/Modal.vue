<script>
/** Window over the game; the browser keeps the focus inside, Escape closes it. */
export default {
  name: 'Modal',
  props: { heading: { type: String, required: true } },
  emits: ['close'],
  /** The browser would scroll down to the first button */
  mounted() { this.$el.showModal(); this.$el.scrollTop = 0; },
  methods: { cancel(e) { e.preventDefault(); this.$emit('close'); } },
};
</script>

<template>
  <dialog class="modal panel" :aria-label="heading" @cancel="cancel" @keydown.stop>
    <h2>{{ heading }}</h2>
    <slot />
  </dialog>
</template>
