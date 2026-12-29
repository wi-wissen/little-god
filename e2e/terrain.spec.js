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

test('roads, worn paths and dune patches soften continuously with distance', async ({ page }) => {
  const pixels = await page.evaluate((source) => {
    const canvas = document.createElement('canvas'); canvas.width = 401; canvas.height = 1;
    const gl = canvas.getContext('webgl2'), program = gl.createProgram();
    function attach(type, code) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, '#version 300 es\n' + code); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    attach(gl.VERTEX_SHADER, `out vec3 vLandPos;
      void main() {
        vLandPos = vec3(3.0, 2.0, 3.0);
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
    map(1, 'uMask', 1, [200, 0, 0, 0]);
    map(2, 'uTrail', 3, [0, 0, 0, 0, 180, 0, 0, 0, 0, 0, 0, 0]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const out = new Uint8Array(canvas.width * 4);
    gl.readPixels(0, 0, canvas.width, 1, gl.RGBA, gl.UNSIGNED_BYTE, out);
    return [...out];
  }, fragment);

  for (const [channel, name] of ['road', 'path', 'sand', 'slabs'].entries()) {
    const at = (d) => pixels[4 * d + channel];
    expect(at(40), name).toBeGreaterThan(200);
    expect(at(60), name).toBe(at(40));
    expect(at(120), name).toBeGreaterThan(at(250));
    expect(at(250), name).toBe(at(400));
    expect(at(400), name).toBeLessThan(110);
    if (name !== 'slabs') expect(at(400), name).toBeGreaterThan(20);
    const drops = Array.from({ length: 360 }, (_, i) => at(40 + i) - at(41 + i));
    expect(Math.min(...drops), name).toBeGreaterThanOrEqual(0);
    expect(Math.max(...drops), name).toBeLessThanOrEqual(4); // per metre on an 8-bit channel
  }
});
