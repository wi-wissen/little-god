<script>
import { notesOf } from '../../game/notes.js';
import { clearOf, edgeOf, stacked } from '../clear.js';

/** Ticks between two looks at the world */
const EVERY = 3;

/** Short labels above things of the story, as long as the hand is close to them. Nobody can press them, whatever lies below stays within reach. */
export default {
  name: 'Notes',
  props: { engine: { type: Object, required: true }, hud: { type: Object, required: true } },
  data: () => ({ notes: [] }),
  watch: { 'hud.tick': { immediate: true, handler(tick) { if (this.seen === undefined || Math.abs(tick - this.seen) >= EVERY) this.look(tick); } } },
  beforeUnmount() { cancelAnimationFrame(this.frame); },
  methods: {
    look(tick) {
      const { sim, god, rig } = this.engine, { hand } = sim.gods[god] ?? sim.gods[0], from = [{ x: hand.x / 1000, z: hand.z / 1000 }];
      // A finger is nowhere between two touches: then what counts is what one looks at
      if (rig && matchMedia('(hover: none)').matches) from.push({ x: rig.x, z: rig.z });
      const next = notesOf(this.engine, from); this.seen = tick;
      if (JSON.stringify(next) !== JSON.stringify(this.notes)) this.notes = next;
      if (next.length && !this.frame) this.follow();
    },
    /** Their places on the screen, every frame as long as there are any */
    follow() {
      this.frame = 0;
      if (!this.notes.length) return;
      const { world, canvas } = this.engine, { camera } = world, w = canvas.clientWidth, h = canvas.clientHeight, card = document.querySelector('.dialogue')?.getBoundingClientRect(), top = Math.max(0, ...[...document.querySelectorAll('.strip, .strip .plate')].map((e) => e.getBoundingClientRect().bottom));
      const taken = [];
      this.notes.forEach((n, i) => {
        const el = this.$el.children?.[i]; if (!el) return; // in the order of the list, which $refs do not promise
        const p = camera.position.clone().set(n.x, n.y, n.z).project(camera), seen = p.z < 1 && Math.abs(p.x) < 0.96 && Math.abs(p.y) < 0.9;
        const size = { w: el.offsetWidth, h: el.offsetHeight }, away = n.aim && !seen;
        el.classList.toggle('away', !!away);
        if (away) {
          const v = camera.position.clone().set(n.x, n.y, n.z).applyMatrix4(camera.matrixWorldInverse), e = edgeOf(v, size, { w, h }, top), to = clearOf(stacked(e, size, taken, h / 2), size, { w, h }, card, true, top);
          taken.push({ ...to, ...size });
          for (const [k, v] of [['--turn', `${e.turn}deg`], ['--ax', `${e.ax}px`], ['--ay', `${e.ay}px`]]) el.style.setProperty(k, v); el.style.visibility = 'visible';
          el.style.transform = `translate(${Math.round(to.x)}px, ${Math.round(to.y)}px) translate(-50%, -100%)`;
          return;
        }
        const at = clearOf({ x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h }, size, { w, h }, card, n.mark > 0, top);
        el.style.visibility = p.z < 1 && (seen || n.mark) ? 'visible' : 'hidden';
        el.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px) translate(-50%, -100%)`;
      });
      this.frame = requestAnimationFrame(() => this.follow());
    },
  },
};
</script>

<template>
  <ul v-if="notes.length" class="notes" data-test="notes">
    <li v-for="n in notes" :key="n.id" :class="{ mark: n.mark, aim: n.aim }" :data-test="`note-${n.id}`">{{ $t(n.text.includes('.') ? n.text : `note.${n.text}`, n.params) }}<small v-if="n.more">{{ $t(n.more) }}</small><i v-if="n.aim" class="way" aria-hidden="true" /></li>
  </ul>
</template>
