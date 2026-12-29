// The key visual comes alive: one small WebGL picture over the two still ones. The paintings bend a little with the pointer (depth), the water moves,
// lanterns flicker, mist drifts over the moor, and the line between the halves glows. Without WebGL the still pictures simply stay.

import { wave } from './line.js';

const N = 25;
const VERT = 'attribute vec2 p; varying vec2 v; void main() { v = p * vec2(0.5, -0.5) + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
const FRAG = `precision highp float;
varying vec2 v;
uniform sampler2D good, evil, map;
uniform vec4 rect;            // part of the painting that is seen: x, y, width, height
uniform vec2 size, look;      // of the picture in points; where the pointer is, −1 … 1
uniform float seam, time, wave[${N}];
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
float line(float y) { float k = clamp(y, 0.0, 0.9999) * ${N - 1}.0; int n = int(k); float a = 0.0, b = 0.0; for (int i = 0; i < ${N}; i++) { if (i == n) a = wave[i]; if (i == n + 1) b = wave[i]; } return mix(a, b, fract(k)); }
void main() {
  vec2 uv = rect.xy + v * rect.zw;
  float d = texture2D(map, uv).r;
  d = texture2D(map, uv + look * d * 0.007).r;
  uv = (uv - 0.5) * 0.984 + 0.5 + look * vec2(0.0075, 0.005) * (d - 0.35);
  vec3 m = texture2D(map, uv).rgb;
  // The water: closer waves are larger
  float near = smoothstep(0.38, 0.8, uv.y), row = uv.y * mix(420.0, 150.0, near);
  float swell = sin(row + time * 1.1 + 2.2 * noise(vec2(uv.x * 9.0, uv.y * 30.0 + time * 0.25)));
  vec2 wet = uv + vec2(swell * mix(0.0006, 0.0017, near), 0.0) * m.g;
  float x = seam + line(v.y) * size.y / size.x + sin(v.y * 5.0 + time * 0.7) * 0.0022, off = (v.x - x) * size.x;
  vec3 a = texture2D(good, wet).rgb, b = texture2D(evil, wet).rgb;
  a += m.g * vec3(1.0, 0.86, 0.72) * pow(max(0.0, noise(vec2(uv.x * 90.0, row * 0.8 + time * 0.9)) * noise(vec2(uv.x * 40.0 - time * 0.3, row * 0.5))), 3.0) * 0.28;
  a += a * m.b * 0.1 * sin(time * 2.3 + uv.x * 40.0);
  // Lanterns and windows of the moor breathe, each on its own
  float flame = noise(vec2(time * 2.6 + floor(uv.x * 14.0) * 7.0, floor(uv.y * 9.0) * 3.0));
  b *= 1.0 + m.b * (flame * 0.85 - 0.32);
  // Mist over the bay
  float band = smoothstep(0.22, 0.42, uv.y) * (1.0 - smoothstep(0.5, 0.74, uv.y)) * (1.0 - 0.55 * d);
  b += vec3(0.30, 0.235, 0.205) * band * smoothstep(0.42, 0.95, noise(vec2(uv.x * 3.2 - time * 0.035, uv.y * 9.0)) * 0.7 + noise(vec2(uv.x * 8.0 + time * 0.05, uv.y * 20.0)) * 0.4) * 0.6;
  float px = max(1.0, size.y / 900.0);
  vec3 c = mix(a, b, smoothstep(-0.7, 0.7, off));
  // Light runs along the edge and falls a little on both sides
  c += vec3(1.0, 0.62, 0.22) * (exp(-abs(off) / (26.0 * px)) * 0.20 + exp(-abs(off) / (90.0 * px)) * 0.10) * (0.85 + 0.3 * noise(vec2(v.y * 6.0 - time * 0.5, 3.0)));
  c *= 1.0 - 0.45 * smoothstep(5.0 * px, 1.5 * px, abs(off - 1.2 * px));
  float run = 0.95 + 0.7 * pow(noise(vec2(v.y * 5.0 - time * 0.6, 9.0)), 2.0);
  c = mix(c, vec3(1.0, 0.79, 0.42) * run, smoothstep(2.6 * px, 1.4 * px, abs(off)));
  gl_FragColor = vec4(c, 1.0);
}`;

const loaded = (img) => (img.complete && img.naturalWidth ? Promise.resolve() : new Promise((r, no) => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', no, { once: true }); }));

/** @param {HTMLCanvasElement} canvas @returns {null | { load(good: HTMLImageElement, evil: HTMLImageElement, map: string): Promise<void>, draw(s: any): void, dispose(): void }} null without fast WebGL */
export function alive(canvas, force = false) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: !force, powerPreference: 'low-power' });
  if (!gl) return null;
  const named = gl.getExtension('WEBGL_debug_renderer_info');
  if (!force && named && /swiftshader|llvmpipe|softpipe|software/i.test(String(gl.getParameter(named.UNMASKED_RENDERER_WEBGL)))) { gl.getExtension('WEBGL_lose_context')?.loseContext(); return null; }
  const program = gl.createProgram();
  for (const [type, text] of /** @type {const} */ ([[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]])) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
  gl.bindAttribLocation(program, 0, 'p'); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(program)); return null; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['good', 'evil', 'map', 'rect', 'size', 'look', 'seam', 'time', 'wave'].map((n) => [n, gl.getUniformLocation(program, n)])), textures = [0, 1, 2].map(() => gl.createTexture());
  gl.uniform1fv(u.wave, wave(N)); gl.uniform1i(u.good, 0); gl.uniform1i(u.evil, 1); gl.uniform1i(u.map, 2);
  return {
    async load(good, evil, map) {
      const own = new Image(); own.decoding = 'async'; own.src = map;
      await Promise.all([good, evil, own].map(loaded));
      if (gl.isContextLost()) throw new Error('lost');
      [good, evil, own].forEach((img, i) => {
        gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, textures[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
      });
    },
    draw({ rect, w, h, look, seam, time }) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4f(u.rect, rect[0], rect[1], rect[2], rect[3]); gl.uniform2f(u.size, w, h); gl.uniform2f(u.look, look[0], look[1]); gl.uniform1f(u.seam, seam); gl.uniform1f(u.time, time);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
