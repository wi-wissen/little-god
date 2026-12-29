// Where the keyboard is. Whoever uses mouse or finger keeps the focus on the page, so that Space and P go on being keys of the game.

/** Was the last thing done with the keyboard? The browser shows the focus only then. */
export const keyed = () => !!globalThis.document?.activeElement?.matches?.(':focus-visible');
/** Remember who has the focus. @returns {() => void} gives it back, if it is still there */
export function rememberFocus() {
  const el = keyed() ? /** @type {HTMLElement} */ (document.activeElement) : null;
  return () => { if (el?.isConnected) el.focus({ preventScroll: true }); };
}
