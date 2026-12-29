<script>
/** What a card of a sheet is, told inside the sheet: for fingers, which cover what floats over them. */
export default { name: 'Told', props: { /** { title, text, note } */ tip: { type: Object, default: null } } };
</script>

<template><p v-if="tip" class="told" role="status" data-test="told"><b>{{ tip.title }}</b> {{ tip.text }} <small v-if="tip.note">{{ tip.note }}</small></p></template>
