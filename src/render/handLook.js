// Display only. The game stores the same pointer and the same grip for both hands.
export const SKIN = { ivory: 0xf2c3a2, sand: 0xdfa075, honey: 0xb87954, chestnut: 0x8c4f37, walnut: 0x573024 };
export const HAND_OPTIONS = {
  side: ['right', 'left'],
  surface: ['white', 'black', ...Object.keys(SKIN)],
  sign: ['star', 'leaf'],
};
export const handLook = { side: 'right', surface: 'white', sign: 'star' };
