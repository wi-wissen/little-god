import { dropResource } from '../systems/hand.js';

/** Put down what somebody carries as a pile. Only over water it is lost; then an event tells. */
export function putDown(sim, p) {
  const c = p.carry;
  p.carry = null;
  if (!c?.amount) return;
  if (sim.terrain.isWater(p.x, p.z)) sim.emit('lost', { res: c.res, amount: c.amount, x: p.x, z: p.z });
  else dropResource(sim, c.res, c.amount, p.x, p.z);
}

/** Stop at once; job and place stay. */
export function dropWork(sim, p) {
  putDown(sim, p);
  p.path = null; p.step = 0; p.anim = 'stand';
  if (p.task) Object.assign(p.task, { do: 0, acc: 0, miss: 0, target: 0, res: '', want: 0 });
}
