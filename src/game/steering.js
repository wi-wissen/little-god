// How the camera answers, the same for mouse, fingers and keys; the settings write it (ui/settings.js), Input reads it.

/** move, turn (and tilt), zoom: factor, 1 = as the hand goes; back*: the other way round, for mouse and fingers. Keys keep their way, they can be changed */
export const steering = { move: 1, turn: 1, zoom: 1, backMove: false, backTurn: false, backTilt: false, backZoom: false };
const way = (name, back) => (steering[back] ? -steering[name] : steering[name]);
export const pulls = () => way('move', 'backMove'), turns = () => way('turn', 'backTurn'), tilts = () => way('turn', 'backTilt'), zooms = () => way('zoom', 'backZoom');
/** Which factor an axis of the keys follows */
export const PACE = { x: 'move', z: 'move', turn: 'turn', tilt: 'turn', zoom: 'zoom' };
