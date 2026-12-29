// How long the graphics card works on a picture, where the browser tells it (EXT_disjoint_timer_query_webgl2). The answer comes some frames later.

const MOST = 6;

/** @param {any} renderer @returns {{ begin(): void, end(): void, take(f: (ms: number) => void): void, dispose(): void } | null} null: the browser does not tell */
export function createGpuTimer(renderer) {
  const gl = renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if (!ext) return null;
  let list = [], on = null;
  return {
    begin() { if (on || list.length >= MOST) return; on = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, on); },
    end() { if (!on) return; gl.endQuery(ext.TIME_ELAPSED_EXT); list.push(on); on = null; },
    take(f) {
      const broken = gl.getParameter(ext.GPU_DISJOINT_EXT);
      while (list.length && gl.getQueryParameter(list[0], gl.QUERY_RESULT_AVAILABLE)) { const q = list.shift(); if (!broken) f(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); }
    },
    dispose() { for (const q of list) gl.deleteQuery(q); list = []; },
  };
}
