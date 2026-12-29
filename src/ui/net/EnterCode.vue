<script>
import { codeOf } from './address.js';

/** Way into a room for whoever has only heard the code. */
export default {
  name: 'EnterCode',
  emits: ['join', 'back'],
  data: () => ({ text: '', wrong: false }),
  mounted() { this.$refs.field.focus(); },
  methods: { go() { const code = codeOf(this.text); if (code) this.$emit('join', code); else this.wrong = true; } },
};
</script>

<template>
  <form class="enter-code" data-test="enter-code" @submit.prevent="go">
    <h2>{{ $t('menu.code') }}</h2>
    <label for="room-code-field">{{ $t('net.code.text') }}</label>
    <input id="room-code-field" ref="field" v-model="text" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" maxlength="300" :aria-invalid="wrong" aria-describedby="room-code-note" data-test="code-field" @input="wrong = false">
    <p id="room-code-note" class="lacking" role="status">{{ wrong ? $t('net.code.wrong') : '' }}</p>
    <div class="row"><button type="button" @click="$emit('back')">{{ $t('menu.back') }}</button><button class="bronze" data-test="code-enter">{{ $t('net.enter') }}</button></div>
  </form>
</template>

<style>
.title .enter-code { display: grid; gap: 14px; width: min(440px, 100%); } .title .enter-code h2 { font-size: calc(30px * min(var(--type), 1.15)); line-height: 1.1; }
.title .enter-code input[type] { width: 100%; min-height: 60px; padding: 4px 12px; border: 0; border-radius: var(--r); background: none; box-shadow: inset 0 0 0 2px var(--stone-3); color: var(--text); font: 800 calc(24px * min(var(--type), 1.15)) var(--words); letter-spacing: 0.08em; text-align: center; text-transform: uppercase; }
.title .enter-code input[aria-invalid='true'] { box-shadow: inset 0 0 0 3px var(--bad); } .enter-code .lacking { min-height: 1.35em; }
</style>
