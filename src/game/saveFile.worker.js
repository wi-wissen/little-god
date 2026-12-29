// Checks a saved game from outside away from the picture; see readGame(). A message that comes while this
// file loads would be lost: so the listener is there first and loads the rest, also the machine the lands are written for.

self.onmessage = async ({ data }) => {
  try { const { readText } = await import('./saveTrial.js'), { loadMachine } = await import('../sim/scripting/machine.js'); await loadMachine(); self.postMessage({ box: readText(data.text, data.cloud) }); } catch (e) { self.postMessage({ code: e.code ?? 'broken', detail: String(e.message) }); }
};
