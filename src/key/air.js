// What flies through the key visual: seeds of the dandelion and gulls over the good half, rain and embers over the evil one. A few strokes on a small canvas.
const TAU = Math.PI * 2, r = (a, b) => a + Math.random() * (b - a);
const seed = () => ({ kind: 'seed', x: r(-0.1, 1), y: r(0.2, 1.05), s: r(5, 11), a: r(0, TAU), v: r(0.008, 0.02), up: r(0.004, 0.016) });
const gull = (i) => ({ kind: 'gull', x: r(0, 0.5), y: r(0.1, 0.3), s: r(5, 10), a: r(0, TAU), v: r(0.012, 0.02) * (i % 2 ? 1 : -1), up: 0 });
const ember = () => ({ kind: 'ember', x: r(0.4, 1.05), y: r(0.45, 1.05), s: r(0.8, 2.1), a: r(0, TAU), v: r(-0.012, 0.004), up: r(0.02, 0.05) });
const drop = () => ({ kind: 'drop', x: r(0, 1.1), y: r(-0.1, 1), s: r(10, 26), a: r(0.06, 0.24), v: 0, up: 0 });

export function air(small) {
  const k = small ? 0.5 : 1, all = [...Array.from({ length: Math.round(16 * k) }, seed), ...Array.from({ length: 4 }, (_, i) => gull(i)), ...Array.from({ length: Math.round(26 * k) }, ember), ...Array.from({ length: Math.round(90 * k) }, drop)];
  /** @param {CanvasRenderingContext2D} c @param {(y: number) => number} edge where the line is at a height, both in shares */
  return (c, w, h, t, dt, edge) => {
    c.clearRect(0, 0, w, h);
    for (const p of all) {
      p.x += p.v * dt; p.y -= p.up * dt; p.a += p.kind === 'drop' ? 0 : dt;
      const bad = p.kind === 'ember' || p.kind === 'drop';
      if (p.kind === 'drop') { p.y += dt * 0.95; p.x -= dt * 0.05; if (p.y > 1.02) Object.assign(p, drop(), { y: -0.05 }); } else if (p.y < -0.05 || p.x < -0.12 || p.x > 1.12) { if (p.kind === 'gull') p.x = p.v > 0 ? -0.05 : 1.05; else Object.assign(p, p.kind === 'seed' ? seed() : ember(), { y: 1.04 }); }
      const x = p.x * w, y = p.y * h, far = (p.x - edge(p.y)) * w * (bad ? 1 : -1), seen = Math.min(1, Math.max(0, far / 24));
      if (!seen) continue;
      if (p.kind === 'drop') { c.strokeStyle = `rgba(226,205,186,${p.a * seen})`; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x - p.s * 0.06, y + p.s); c.stroke(); } else if (p.kind === 'ember') {
        const glow = (0.55 + 0.45 * Math.sin(p.a * 5)) * seen * Math.min(1, p.y * 2); c.fillStyle = `rgba(255,150,60,${glow * 0.22})`; c.beginPath(); c.arc(x + Math.sin(p.a) * 6, y, p.s * 3.4, 0, TAU); c.fill(); c.fillStyle = `rgba(255,196,110,${glow})`; c.beginPath(); c.arc(x + Math.sin(p.a) * 6, y, p.s * 0.8, 0, TAU); c.fill();
      } else if (p.kind === 'gull') {
        const f = Math.sin(p.a * 5) * p.s * 0.5, to = p.v > 0 ? 1 : -1; c.strokeStyle = `rgba(88,74,96,${0.75 * seen})`; c.lineWidth = Math.max(1.2, p.s * 0.17); c.lineCap = 'round'; c.beginPath(); c.moveTo(x - p.s, y - f); c.quadraticCurveTo(x - p.s * 0.4, y - p.s * 0.42, x, y); c.quadraticCurveTo(x + p.s * 0.4, y - p.s * 0.42, x + p.s, y - f); c.moveTo(x, y); c.lineTo(x + to * p.s * 0.2, y + 1); c.stroke();
      } else {
        const sway = Math.sin(p.a * 0.9) * 0.5; c.save(); c.translate(x + Math.sin(p.a * 0.7) * 14, y); c.rotate(sway); c.strokeStyle = `rgba(255,250,232,${0.85 * seen})`; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, p.s); c.lineTo(0, 0);
        for (let i = -3; i <= 3; i++) { c.moveTo(0, 0); c.lineTo(Math.sin(i * 0.36) * p.s * 0.8, -Math.cos(i * 0.36) * p.s * 0.8); } c.stroke(); c.fillStyle = `rgba(120,84,48,${0.9 * seen})`; c.beginPath(); c.ellipse(0, p.s * 1.1, 0.9, 2.2, 0, 0, TAU); c.fill(); c.restore();
      }
    }
  };
}
