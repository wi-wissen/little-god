<script>
import { machine } from '../../sim/scripting/machine.js';
import { indent, moveLines, newLine, type } from './editText.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Coloured text as HTML; everything out of the script is escaped. */
export function paint(source) {
  let out = '', at = 0;
  for (const r of machine().highlightRanges(source)) { out += `${esc(source.slice(at, r.from))}<span class="tk-${r.cls}">${esc(source.slice(r.from, r.to))}</span>`; at = r.to; }
  return out + esc(source.slice(at));
}

/** The code window: a real text field (keyboard, selection, undo, screen keyboard) over the same text in colours. */
export default {
  name: 'CodeEditor',
  props: { modelValue: { type: String, required: true }, errorLine: { type: Number, default: 0 }, label: { type: String, default: 'Python' } },
  emits: ['update:modelValue'],
  computed: { count() { return this.modelValue.split('\n').length; }, html() { return `${paint(this.modelValue)}\n`; } },
  methods: {
    input(e) { this.$emit('update:modelValue', e.target.value); },
    /** Apply an edit from editText.js so that Ctrl+Z of the browser knows it. */
    apply(edit) {
      const ta = this.$refs.area;
      if (!edit || !ta) return;
      ta.focus({ preventScroll: true });
      ta.setSelectionRange(edit.from, edit.to);
      if (!(edit.put ? document.execCommand?.('insertText', false, edit.put) : edit.from === edit.to || document.execCommand?.('delete'))) { ta.value = edit.text; }
      if (ta.value !== edit.text) ta.value = edit.text;
      ta.setSelectionRange(edit.start, edit.end);
      this.$emit('update:modelValue', edit.text);
      this.$nextTick(() => this.sync());
    },
    edit(fn, ...more) { const ta = this.$refs.area; this.apply(fn(ta.value, ta.selectionStart, ta.selectionEnd, ...more)); },
    press(k) { if (k.indent) this.edit(indent, k.indent); else if (k.move) this.edit(moveLines, k.move); else this.edit(type, k.text, k.back ?? 0); },
    key(e) {
      if (e.isComposing) return;
      if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); this.edit(newLine); } else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); this.edit(moveLines, e.key === 'ArrowUp' ? -1 : 1); }
      // Whoever has no mouse leaves the field with Escape and then Tab
      else if (e.key === 'Tab' && !this.leaving) { e.preventDefault(); this.edit(indent, e.shiftKey ? -1 : 1); }
      this.leaving = e.key === 'Escape';
      if (this.leaving) e.stopPropagation();
    },
    sync() { const { area, pre, gutter, mark } = this.$refs; if (!area) return; pre.scrollTop = gutter.scrollTop = area.scrollTop; pre.scrollLeft = area.scrollLeft; mark.style.transform = `translateY(${-area.scrollTop}px)`; },
    /** Bring a line into the middle and put the cursor there. */
    reveal(n) {
      const ta = this.$refs.area, lines = this.modelValue.split('\n'), at = lines.slice(0, n - 1).reduce((s, l) => s + l.length + 1, 0), high = parseFloat(getComputedStyle(ta).lineHeight) || 24;
      ta.focus({ preventScroll: true }); ta.setSelectionRange(at, at + (lines[n - 1]?.length ?? 0));
      ta.scrollTop = Math.max(0, (n - 1) * high - ta.clientHeight / 2); ta.scrollLeft = 0;
      this.sync();
    },
  },
};
</script>

<template>
  <div class="ce" data-test="code">
    <div ref="gutter" class="ce-gutter" aria-hidden="true"><div v-for="n in count" :key="n" :class="{ error: n === errorLine }">{{ n }}</div></div>
    <div class="ce-field">
      <div ref="mark" class="ce-mark" aria-hidden="true"><div v-if="errorLine" :style="{ '--line': errorLine - 1 }" data-test="code-error-line" /></div>
      <!-- eslint-disable-next-line vue/no-v-html -->
      <pre ref="pre" class="ce-text" aria-hidden="true" v-html="html" />
      <textarea ref="area" class="ce-text" :value="modelValue" :aria-label="label" :aria-invalid="!!errorLine" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" wrap="off" data-test="code-input" @input="input" @keydown="key" @scroll="sync" />
    </div>
  </div>
</template>
