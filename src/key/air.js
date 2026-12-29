// What flies through the key visual: seeds of the dandelions on the shore, and gulls far out. A few strokes on a small canvas.
const TAU = Math.PI * 2, r = (a, b) => a + Math.random() * (b - a);
const seed = () => ({ kind: 'seed', x: r(-0.1, 1), y: r(0.45, 1.05), s: r(5, 11), a: r(0, TAU), v: r(0.008, 0.02), up: r(0.004, 0.016) });
const gull = (i) => ({ kind: 'gull', x: r(0, 1), y: r(0.4, 0.58), s: r(4, 8), a: r(0, TAU), v: r(0.008, 0.014) * (i % 2 ? 1 : -1), up: 0 });

export function air(small) {
  const all = [...Array.from({ length: small ? 7 : 14 }, seed), ...Array.from({ length: small ? 2 : 4 }, (_, i) => gull(i))];
  /** @param {CanvasRenderingContext2D} c */
  return (c, w, h, dt) => {
    c.clearRect(0, 0, w, h);
    for (const p of all) {
      p.x += p.v * dt; p.y -= p.up * dt; p.a += dt;
      if (p.y < -0.05 || p.x < -0.12 || p.x > 1.12) { if (p.kind === 'gull') p.x = p.v > 0 ? -0.05 : 1.05; else Object.assign(p, seed(), { y: 1.04 }); }
      const x = p.x * w, y = p.y * h;
      if (p.kind === 'gull') {
        const f = Math.sin(p.a * 5) * p.s * 0.5, to = p.v > 0 ? 1 : -1; c.strokeStyle = 'rgba(88,74,96,.7)'; c.lineWidth = Math.max(1.2, p.s * 0.17); c.lineCap = 'round'; c.beginPath(); c.moveTo(x - p.s, y - f); c.quadraticCurveTo(x - p.s * 0.4, y - p.s * 0.42, x, y); c.quadraticCurveTo(x + p.s * 0.4, y - p.s * 0.42, x + p.s, y - f); c.moveTo(x, y); c.lineTo(x + to * p.s * 0.2, y + 1); c.stroke();
      } else {
        const sway = Math.sin(p.a * 0.9) * 0.5; c.save(); c.translate(x + Math.sin(p.a * 0.7) * 14, y); c.rotate(sway); c.strokeStyle = 'rgba(255,250,232,.85)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, p.s); c.lineTo(0, 0);
        for (let i = -3; i <= 3; i++) { c.moveTo(0, 0); c.lineTo(Math.sin(i * 0.36) * p.s * 0.8, -Math.cos(i * 0.36) * p.s * 0.8); } c.stroke(); c.fillStyle = 'rgba(120,84,48,.9)'; c.beginPath(); c.ellipse(0, p.s * 1.1, 0.9, 2.2, 0, 0, TAU); c.fill(); c.restore();
      }
    }
  };
}
