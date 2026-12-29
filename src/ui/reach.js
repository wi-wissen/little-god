// Is the player just reaching for something? A card that would take its place waits so long (App.vue: the building wish on low screens). Pure: events and rectangles come in, times in ms.

/** Free ground around the thing (px) that still counts, and how long the pointer may have been away */
export const REACH_PX = 40, REACH_MS = 1500;

export class Reach {
  constructor() { this.held = null; this.last = -Infinity; }
  /** @param {{ type: string, pointerId: number, clientX: number, clientY: number }} e @param {{ left: number, top: number, right: number, bottom: number }|null} box of the thing, null: not to be seen */
  see(e, box, now) {
    const near = !!box && e.clientX >= box.left - REACH_PX && e.clientX <= box.right + REACH_PX && e.clientY >= box.top - REACH_PX && e.clientY <= box.bottom + REACH_PX;
    if (e.type === 'pointerdown') this.held = near ? e.pointerId : null;
    // a pull that began here belongs to it, wherever it goes
    if (near || this.held === e.pointerId) this.last = now;
    if ((e.type === 'pointerup' || e.type === 'pointercancel') && this.held === e.pointerId) this.held = null;
  }
  busy(now) { return this.held !== null || now - this.last < REACH_MS; }
}
