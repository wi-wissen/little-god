// The key visual comes alive: one small WebGL picture over the still one. It bends a little with the pointer (depth), the waves come in and glitter,
// and the wind goes through the mane of the cub. Without WebGL the still picture simply stays.

const VERT = 'attribute vec2 p; varying vec2 v; void main() { v = p * vec2(0.5, -0.5) + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
const FRAG = `precision highp float;
varying vec2 v;
uniform sampler2D shore, map;   // map: red depth, green water, blue the cub (scripts/key/web.py)
uniform vec4 rect;              // part of the picture that is seen: x, y, width, height
uniform vec2 look;              // where the pointer is, −1 … 1
uniform float time;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
void main() {
  vec2 uv = rect.xy + v * rect.zw;
  float d = texture2D(map, uv).r;
  uv = (uv - 0.5) * 0.988 + 0.5 + look * vec2(0.005, 0.0035) * (d - 0.35);
  vec3 m = texture2D(map, uv).rgb;
  // The water: closer waves are larger and slower
  float near = clamp((uv.y - 0.6) * 2.5, 0.0, 1.0), row = uv.y * mix(520.0, 170.0, near);
  float swell = sin(row - time * 1.2 + 2.6 * noise(vec2(uv.x * 9.0, uv.y * 30.0 - time * 0.25)));
  vec2 to = vec2(swell * mix(0.0005, 0.002, near), cos(row * 0.6 - time) * mix(0.0002, 0.0012, near)) * m.g;
  // The wind: gusts go through the fur, the ground below stays
  float gust = 0.35 + 0.65 * noise(vec2(time * 0.35, 4.0));
  to += vec2(sin(time * 2.1 + uv.y * 70.0 + uv.x * 25.0) * 0.00055, sin(time * 1.3) * 0.0007) * gust * smoothstep(0.5, 1.0, m.b);
  // What is moved must not fetch anything from the other side of its edge
  vec3 there = texture2D(map, uv + to).rgb; to *= min(1.0, there.g + there.b);
  vec3 c = texture2D(shore, uv + to).rgb;
  // Low sun on the crests
  float crest = smoothstep(0.62, 0.86, dot(c, vec3(0.3, 0.59, 0.11)));
  c += m.g * crest * vec3(1.0, 0.86, 0.62) * smoothstep(0.35, 0.8, noise(vec2(uv.x * 60.0 + time * 0.5, uv.y * 260.0 - time * 1.1)) * (0.7 + 0.5 * noise(vec2(uv.x * 14.0 - time * 0.2, uv.y * 40.0)))) * 0.16;
  gl_FragColor = vec4(c, 1.0);
}`;

const loaded = (img) => (img.complete && img.naturalWidth ? Promise.resolve() : new Promise((r, no) => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', no, { once: true }); }));

/** @param {HTMLCanvasElement} canvas @returns {null | { load(shore: HTMLImageElement, map: string): Promise<void>, draw(s: any): void, dispose(): void }} null without fast WebGL */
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
  const u = Object.fromEntries(['shore', 'map', 'rect', 'look', 'time'].map((n) => [n, gl.getUniformLocation(program, n)])), textures = [0, 1].map(() => gl.createTexture());
  gl.uniform1i(u.shore, 0); gl.uniform1i(u.map, 1);
  return {
    async load(shore, map) {
      const own = new Image(); own.decoding = 'async'; own.src = map;
      await Promise.all([shore, own].map(loaded));
      if (gl.isContextLost()) throw new Error('lost');
      [shore, own].forEach((img, i) => {
        gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, textures[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
      });
    },
    draw({ rect, look, time }) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4f(u.rect, rect[0], rect[1], rect[2], rect[3]); gl.uniform2f(u.look, look[0], look[1]); gl.uniform1f(u.time, time);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
