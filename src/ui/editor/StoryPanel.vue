<script>
import { blockText, readStory, renameRow, storyText } from '../../sim/editor/story.js';
import { checkStory } from '../../sim/editor/storyCheck.js';
import { scriptErrorText } from '../../i18n/index.js';
import CodeEditor from '../script/CodeEditor.vue';
import CommandHelp from '../script/CommandHelp.vue';
import KeyBar from '../script/KeyBar.vue';
import { insertCommand } from '../script/editText.js';
import { example, isWhole } from '../script/help.js';
import Glyph from './Glyph.vue';
import StoryForm from './StoryForm.vue';
import { ADDS, mayAdd, newBlock, newCode, rowsOf, snippet, titleOf } from './storyParts.js';
import { nameOf, rowName } from './worlds.js';

/** A pause this long in the typing (ms) makes a step that can be taken back */
const REST = 700;
/** The story of the world, as blocks or as code. Both show the same script; whatever changes is handed up as its new text. */
export default {
  name: 'StoryPanel',
  components: { CodeEditor, CommandHelp, Glyph, KeyBar, StoryForm },
  provide() { return { ctx: this.ctx }; },
  /** trial: { error, story }: what went wrong while this very text was played */
  props: { trial: { type: Object, default: null }, world: { type: Object, required: true }, look: { type: Object, default: () => ({ code: false }) }, pick: { type: Function, required: true } },
  emits: ['change', 'typing'],
  data() { const self = this; return { text: this.world.story, open: -1, adding: false, helping: false, sure: -1, adds: ADDS, ctx: { get world() { return self.world; }, get rows() { return self.rows; }, pick: (kind, answer) => self.pick(kind, answer) } }; },
  computed: {
    /** With the text that is being typed, not only with the last step */
    now() { return this.text === this.world.story ? this.world : { ...this.world, story: this.text }; },
    story() { return readStory(this.text); },
    rows() { return rowsOf(this.story); },
    problems() { return checkStory(this.now); },
    error() { const p = this.problems.find((x) => x.code === 'storyError') ?? (this.trial?.story === this.text ? { params: { script: this.trial.error } } : null); return p ? { line: p.params.script.line ?? 0, ...scriptErrorText(p.params.script) } : null; },
    addable() { return this.adds.filter((k) => mayAdd(k, this.story, this.rows)); },
  },
  watch: {
    // Undo, redo, another world: what is shown is always what the world says
    'world.story'(v) { if (v !== this.text) { clearTimeout(this.timer); this.text = v; this.sure = -1; } },
  },
  beforeUnmount() { this.flush(); },
  methods: {
    type(v) { this.text = v; this.$emit('typing'); clearTimeout(this.timer); this.timer = setTimeout(this.flush, REST); },
    /** Nothing that was typed may wait any longer: the world is being saved, tried or left. */
    flush() { clearTimeout(this.timer); if (this.text !== this.world.story) this.$emit('change', this.text); },
    /** Take over changed blocks. */
    write(story = this.story) { this.text = storyText(story); this.flush(); },
    turn(code) { this.flush(); this.look.code = code; this.adding = false; },

    // ---------- blocks ----------

    change(i, node) { const blocks = this.story.blocks.slice(); blocks[i] = { ...blocks[i], node }; this.write({ ...this.story, blocks }); },
    kindOf: (b) => b.node?.name ?? 'code',
    title(b) { const n = b.node; if (!n) return ''; const own = titleOf(n, this.$i18n.lang), id = n.items[0]?.node; return own && own !== '…' ? own : ['quest', 'trifle', 'event', 'step', 'hint'].includes(n.name) && id?.t === 'str' ? nameOf(id.v) : ''; },
    note(b) { return /^\s*#\s?(.*)$/m.exec(b.lead)?.[1] ?? ''; },
    codeOf: (b) => blockText(b).trimEnd(),
    lines: (b) => blockText(b).trimEnd().split('\n').length,
    toggle(i) { this.open = this.open === i ? -1 : i; this.sure = -1; },
    add(kind) {
      const { story } = this, end = story.blocks.findIndex((b) => b.node?.name === 'outro'), at = kind === 'intro' ? 0 : end >= 0 ? end : story.blocks.length, fresh = newBlock(kind, this.ctx), blocks = story.blocks.slice();
      if (!story.blocks.length) fresh.lead = '';
      blocks.splice(at, 0, fresh);
      this.adding = false; this.open = at;
      this.write({ ...story, blocks });
      this.$nextTick(() => this.$refs.list?.children[at]?.scrollIntoView({ block: 'nearest' }));
    },
    move(i, by) { const blocks = this.story.blocks.slice(), k = i + by; if (!blocks[k]) return; [blocks[i], blocks[k]] = [blocks[k], blocks[i]]; this.open = k; this.write({ ...this.story, blocks }); },
    drop(i) { if (this.sure !== i) { this.sure = i; return; } this.sure = -1; this.open = -1; this.write({ ...this.story, blocks: this.story.blocks.filter((_, k) => k !== i) }); },
    idOf: (b) => (b.node?.name === 'event' && b.node.items[0]?.node.t === 'str' ? b.node.items[0].node.v : ''),
    rename(b, e) {
      const old = this.idOf(b), name = e.target.value.trim().replace(/\s+/g, '_');
      if (!/^(?!(t|q)\d+$|goal$|hold$)[A-Za-z]\w{0,39}$/.test(name) || this.rows.some((r) => r.id === name)) { e.target.value = old; return; }
      this.write(renameRow({ ...this.story, blocks: this.story.blocks.map((x) => ({ ...x })) }, old, name));
    },

    // ---------- code ----------

    async show(line) { if (!this.look.code) this.turn(true); this.helping = false; await this.$nextTick(); this.$refs.code?.reveal(line || 1); },
    insert(name) {
      const { code } = this.$refs, ta = code.$refs.area, text = ADDS.includes(name) ? newCode(name, this.ctx) : snippet(name, this.ctx) ?? example(name);
      this.helping = false;
      this.$nextTick(() => code.apply(insertCommand(ta.value, ta.selectionStart, ta.selectionEnd, text, isWhole(name))));
    },
    saying(p) { return this.$t(`editor.check.${p.code}`, { row: p.params.row ? rowName(p.params.row) : '', what: p.params.name ?? '', side: p.params.side ? this.$t(`story.side.${p.params.side}`) : '' }); },
  },
};
</script>

<template>
  <div class="st" data-test="story">
    <div class="st-top">
      <div class="st-views" role="tablist"><button role="tab" :aria-selected="!look.code" data-test="st-blocks" @click="turn(false)">{{ $t('story.blocks') }}</button><button role="tab" :aria-selected="look.code" data-test="st-code" @click="turn(true)">{{ $t('story.code') }}</button></div>
      <button v-if="look.code" class="st-help" :aria-pressed="helping" data-test="st-help" @click="helping = !helping"><Glyph name="book" />{{ $t('code.help') }}</button>
      <button v-else :aria-expanded="adding" data-test="st-add" @click="adding = !adding"><Glyph name="plus" />{{ $t('story.add') }}</button>
    </div>
    <div v-if="error" class="st-error" role="alert" data-test="st-error"><Glyph name="error" /><p><b>{{ error.title }}</b> {{ error.text }}</p><button @click="show(error.line)">{{ $t('story.showLine') }}</button></div>

    <template v-if="look.code">
      <CommandHelp v-if="helping" @insert="insert" @close="helping = false" />
      <CodeEditor v-show="!helping" ref="code" :model-value="text" :error-line="error?.line ?? 0" :label="$t('story.code')" @update:model-value="type" />
      <KeyBar v-show="!helping" @press="$refs.code.press($event)" />
    </template>
    <div v-else class="st-body">
      <div v-if="adding || !story.blocks.length" class="st-adds">
        <p v-if="!story.blocks.length" class="note">{{ $t('story.empty') }}</p>
        <button v-for="k in addable" :key="k" :data-test="`st-add-${k}`" @click="add(k)"><Glyph :name="k" /><span><b>{{ $t(`story.kind.${k}`) }}</b><small>{{ $t(`story.kind.${k}.text`) }}</small></span></button>
      </div>
      <ol ref="list" class="st-list">
        <li v-for="(b, i) in story.blocks" :key="i" class="st-block" :class="{ open: open === i }" :data-test="`st-block-${kindOf(b)}`">
          <button class="st-head" :aria-expanded="open === i" @click="toggle(i)"><Glyph :name="kindOf(b)" /><span><b>{{ $t(`story.kind.${kindOf(b)}`) }}</b> {{ title(b) }}<small v-if="!b.node">{{ $t(lines(b) === 1 ? 'story.oneLine' : 'story.lines', { n: lines(b) }) }}</small><small v-else-if="note(b)">{{ note(b) }}</small></span><Glyph :name="open === i ? 'up' : 'down'" /></button>
          <div v-if="open === i" class="st-inside">
            <label v-if="idOf(b)" class="st-part"><span class="st-label">{{ $t('editor.name') }}</span><input :value="idOf(b)" maxlength="40" @change="rename(b, $event)"></label>
            <StoryForm v-if="b.node" :node="b.node" @change="change(i, $event)" />
            <template v-else><p class="note">{{ $t('story.codeNote') }}</p><pre class="st-pre">{{ codeOf(b) }}</pre></template>
            <div class="st-acts"><button class="square" :disabled="!i" :aria-label="$t('story.earlier')" @click="move(i, -1)"><Glyph name="up" /></button><button class="square" :disabled="i === story.blocks.length - 1" :aria-label="$t('story.later')" @click="move(i, 1)"><Glyph name="down" /></button><button class="st-del" :class="{ danger: sure === i }" @click="drop(i)"><Glyph name="trash" />{{ $t(sure === i ? 'editor.removeSure' : 'editor.remove') }}</button></div>
          </div>
        </li>
      </ol>
      <ul v-if="problems.length && !error" class="st-notes" data-test="st-notes"><li v-for="(p, i) in problems" :key="i"><Glyph name="warn" />{{ saying(p) }}</li></ul>
    </div>
  </div>
</template>
