// One strip of pixels is a whole zoom. Keep the point on the ground fixed and read the actual
// masks before lighting, so neither the sun nor a change of mesh can hide a jump.
import { expect, test } from '@playwright/test';
import { patchGroundFragment } from '../src/render/views/terrain.js';

const fragment = patchGroundFragment(`
#define varying in
#define texture2D texture
precision highp float;
uniform vec3 cameraPosition;
#include <common>
out vec4 result;
void main() {
  vec3 vViewPosition = vec3(gl_FragCoord.x - 0.5, 0.0, 0.0);
  vec4 diffuseColor = vec4(1.0);
  #include <color_fragment>
  result = vec4(road, footway, sand, slab);
}
#if 0 // No lighting stages in this test.
#include <roughnessmap_fragment>
#include <normal_fragment_maps>
#include <emissivemap_fragment>
#include <fog_fragment>
#endif
`).replace(/#include <[^>]+>/g, '');

for (const detail of [false, true]) test(`zoom softens the edges of roads and paths while keeping their centres solid (${detail ? 'detailed' : 'simple'})`, async ({ page }) => {
  const [centre, inner, outer, wildCentre, wildEdge, keptEdge, bend] = await page.evaluate((source) => {
    const canvas = document.createElement('canvas'); canvas.width = 401; canvas.height = 1;
    const gl = canvas.getContext('webgl2'), program = gl.createProgram();
    function attach(type, code) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, '#version 300 es\n' + code); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    attach(gl.VERTEX_SHADER, `out vec3 vLandPos; out float vGust;
      void main() {
        vGust = 0.0; vLandPos = vec3(3.0, 2.0, 3.0);
        gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
      }`);
    attach(gl.FRAGMENT_SHADER, source); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const at = (name) => gl.getUniformLocation(program, name);
    gl.uniform1f(at('uLandSize'), 6); gl.uniform3f(at('uSandAt[0]'), 3, 3, 2);
    // A strong path along the middle column, a road across the whole patch, even noise.
    function map(unit, name, width, values) {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(values));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.uniform1i(at(name), unit);
    }
    map(0, 'uNoise', 1, [128, 128, 128, 128]);
    // Sample the centre, then just inside and outside the rim. A higher neighbour
    // moves the crest of the path away from the sample without changing its traffic.
    function sample(lane, neighbour, care = 0) {
      const row = Array.isArray(lane) ? lane : [lane];
      map(1, 'uMask', row.length, row.flatMap(value => [value, 0, 0, 0]));
      map(2, 'uTrail', 3, [0, 0, 0, 0, 180, care, 0, 0, neighbour, 0, 0, 0]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const out = new Uint8Array(canvas.width * 4);
      gl.readPixels(0, 0, canvas.width, 1, gl.RGBA, gl.UNSIGNED_BYTE, out);
      return [...out];
    }
    const plain = [sample(200, 0), sample(128, 112), sample(82, 160)];
    // The same patch of growth at the centre, at a rural verge and at a tended verge.
    map(0, 'uNoise', 1, [230, 128, 128, 128]);
    const verges = [sample(200, 0), sample(128, 112), sample(128, 112, 255)];
    // The undisturbed map is empty under the sample. The bend moves the road
    // one texel into it, while the path edge wanders away by 0.2 metres.
    map(0, 'uNoise', 1, [230, 128, 128, 255]);
    const bend = sample([0, 0, 0, 0, 0, 200, 200, 200, 200], 112);
    return [...plain, ...verges, bend];
  }, detail ? '#define LAND_DETAIL\n' + fragment : fragment);

  for (const d of [250, 400]) {
    expect(bend[4 * d], 'road follows the bend').toBe(centre[4 * d]);
    expect(bend[4 * d + 1], 'path keeps its offset').toBeLessThan(inner[4 * d + 1] - 50);
    expect(wildCentre[4 * d]).toBe(centre[4 * d]);
    expect(wildEdge[4 * d]).toBeLessThan(keptEdge[4 * d]);
    expect(keptEdge[4 * d]).toBeLessThan(inner[4 * d]);
  }

  // Close up a single sample may fall in a joint. At 95 m individual stones have
  // given way to the coverage of the whole road, including its moss and ruts.
  const start = detail ? 95 : 40;

  for (const [channel, name] of ['road', 'path', 'sand', 'slabs'].entries()) {
    const at = (row, d) => row[4 * d + channel];
    if (name === 'sand') {
      expect(at(centre, 40)).toBeGreaterThan(200);
      expect(at(centre, 400)).toBeGreaterThan(20);
      expect(at(centre, 400)).toBeLessThan(110);
    } else {
      for (const d of [start, 120, 250, 400]) expect(at(centre, d), name).toBeGreaterThan(200);
      expect(at(inner, start), name).toBeGreaterThan(200);
      expect(at(outer, start), name).toBeLessThan(10);
      expect(at(inner, 400), name).toBeLessThan(at(inner, start) - 25);
      expect(at(outer, 400), name).toBeGreaterThan(25);
      expect(at(inner, 400), name).toBeGreaterThan(at(outer, 400));
    }
    for (const row of [centre, inner, outer]) {
      if (!detail) expect(at(row, 60), name).toBe(at(row, 40));
      const steps = Array.from({ length: 400 - start }, (_, i) => Math.abs(at(row, start + i) - at(row, start + i + 1)));
      expect(Math.max(...steps), name).toBeLessThanOrEqual(4); // per metre on an 8-bit channel
    }
  }
});
