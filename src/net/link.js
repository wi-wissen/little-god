// WebSocket to the server, with reconnecting. A link is { send(object | Uint8Array), close(), onopen, onmessage, onclose };
// after a break onopen comes again and the session says hello with its token.

/** Pauses before the next try, ms; then the last one again and again, TRIES times in all */
const PAUSES = [300, 700, 1500, 3000, 5000, 8000], TRIES = 40;
/** No answer to opening: give up this try, ms. More than this unsent: pictures of hands are left out, bytes */
const OPENING = 10_000, CROWDED = 64_000;

/** @param {string} address ws:// or wss://
 *  @param {{ Socket?: any, page?: any, timer?: (fn: () => void, ms: number) => any, stop?: (id: any) => void }} [env] for tests; page: the document, a hidden one does not reconnect */
export function openLink(address, { Socket = globalThis.WebSocket, page = globalThis.document, timer = (fn, ms) => setTimeout(fn, ms), stop = (id) => clearTimeout(id) } = {}) {
  let socket = null, tries = 0, next = null, done = false, watching = false;
  const link = {
    /** @type {() => void} */ onopen: () => {},
    /** @type {(m: any) => void} object or Uint8Array */ onmessage: () => {},
    /** @type {(final: boolean) => void} final: no more tries */ onclose: () => {},
    /** @returns {boolean} sent? @param {any} m */
    send(m) {
      if (socket?.readyState !== 1 || (m.t === 'cast' && socket.bufferedAmount > CROWDED)) return false;
      try { socket.send(m instanceof Uint8Array ? m : JSON.stringify(m)); return true; } catch { return false; }
    },
    /** Hang up and dial again at once. */
    again() {
      if (done || !socket) return;
      const s = socket;
      socket = null; tries = 0;
      try { s.close(1000); } catch { /* already gone */ }
      later();
    },
    close() {
      done = true;
      stop(next);
      unwatch();
      const s = socket;
      socket = null;
      try { s?.close(1000); } catch { /* already gone */ }
    },
  };
  const seen = () => { if (page?.visibilityState !== 'hidden') { unwatch(); connect(); } };
  const unwatch = () => { if (watching) page.removeEventListener('visibilitychange', seen); watching = false; };
  function later() {
    if (tries >= TRIES) { done = true; link.onclose(true); return; }
    link.onclose(false);
    if (done) return;
    next = timer(() => {
      if (done) return;
      // Asleep it would only come and go and hold up the others
      if (page?.visibilityState === 'hidden') { watching = true; page.addEventListener('visibilitychange', seen); } else connect();
    }, PAUSES[Math.min(tries++, PAUSES.length - 1)]);
  }
  function connect() {
    let s;
    try { s = new Socket(address); } catch { done = true; link.onclose(true); return; }
    socket = s;
    s.binaryType = 'arraybuffer';
    // Old sockets may still speak; only the present one counts
    const lost = () => { if (socket !== s) return; stop(limit); socket = null; if (!done) later(); };
    const limit = timer(() => { if (s.readyState === 0) { try { s.close(); } catch { /* gone */ } lost(); } }, OPENING);
    s.onopen = () => { if (socket !== s) return; stop(limit); tries = 0; link.onopen(); };
    s.onmessage = (e) => {
      if (socket !== s) return;
      let m;
      try { m = typeof e.data === 'string' ? JSON.parse(e.data) : new Uint8Array(e.data); } catch { return; }
      link.onmessage(m);
    };
    s.onclose = lost;
    s.onerror = () => {};
  }
  next = timer(connect, 0);
  return link;
}
