<script>
import { PEOPLES, SPECIES } from '../../sim/editor/world.js';
import { SIZES } from '../../sim/editor/plans.js';
import Glyph from './Glyph.vue';
import { TOOLS, settingsOf, toolOf } from './tools.js';

/** Tools of one part of the editor and the settings of the one in the hand. Emits a tool for the EditorView, or null. */
export default {
  name: 'ToolPanel',
  components: { Glyph },
  props: { part: { type: String, required: true }, active: { type: String, default: '' }, memory: { type: Object, required: true } },
  emits: ['tool'],
  data: () => ({ choices: { people: PEOPLES, size: SIZES, species: SPECIES, bed: ['wet', 'dry'] } }),
  computed: { tools() { return TOOLS[this.part]; }, tool() { return this.tools.find((t) => t.id === this.active) ?? null; }, now() { return this.tool && (this.memory[this.active] ?? settingsOf(this.tool)); } },
  methods: {
    take(id) { const t = toolOf(id); this.$emit('tool', id === this.active ? null : { id, tool: t.make(this.memory[id] ?? settingsOf(t)) }); },
    set(patch) { const next = { ...this.now, ...patch }; this.memory[this.active] = next; this.$emit('tool', { id: this.active, tool: this.tool.make(next) }); },
  },
};
</script>

<template>
  <div class="ed-tools" role="group" :aria-label="$t(`editor.part.${part}`)">
    <button v-for="t in tools" :key="t.id" :aria-pressed="t.id === active" :data-test="`ed-tool-${t.id}`" @click="take(t.id)"><Glyph :name="t.id" /><span>{{ $t(`editor.tool.${t.id}`) }}</span></button>
  </div>
  <div v-if="tool" class="ed-options" data-test="ed-options">
    <p class="note">{{ $t(`editor.tool.${tool.id}.text`) }}</p>
    <label v-if="tool.r" class="ed-range"><span>{{ $t('editor.width') }}</span><input type="range" :min="tool.r[0]" :max="tool.r[1]" :step="tool.r[1] < 10 ? 0.5 : 1" :value="now.r" data-test="ed-width" @input="set({ r: Number($event.target.value) })"><b class="num">{{ now.r * 2 }} m</b></label>
    <label v-if="tool.strength" class="ed-range"><span>{{ $t('editor.strength') }}</span><input type="range" min="1" max="5" :value="now.strength" data-test="ed-strength" @input="set({ strength: Number($event.target.value) })"><b class="num">{{ now.strength }}</b></label>
    <div v-for="k in tool.asks ?? []" :key="k" class="ed-pick" role="group" :aria-label="$t(`editor.${k}`)"><span>{{ $t(`editor.${k}`) }}</span><div class="row"><button v-for="v in choices[k]" :key="v" :aria-pressed="now[k] === v" :data-test="`ed-${k}-${v}`" @click="set({ [k]: v })">{{ $t(`editor.${k}.${v}`) }}</button></div></div>
  </div>
  <p v-else class="note ed-idle">{{ $t(`editor.part.${part}.text`) }}</p>
</template>
