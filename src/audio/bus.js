// The simulation only emits facts. Playback, randomness and preferences stay local.
export const channels = ['nature', 'effects', 'creatures', 'interface', 'music', 'dialogue'];
export const audio = {
  player: null, listeners: [], volume: 0.7,
  levels: Object.fromEntries(channels.map(k => [k, 1])),
  event(e, engine) { for (const f of this.listeners) f(e, engine); },
};
