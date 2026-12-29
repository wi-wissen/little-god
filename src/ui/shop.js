// Names and prices of everything that costs tribute: buildings, miracles, abilities.

import { BUILDINGS } from '../sim/data/buildings.js';
import { MIRACLES } from '../sim/data/miracles.js';
import { priceOf } from '../sim/systems/tribute.js';
import { ICONS } from './art/icons.js';
import { has, t } from '../i18n/index.js';

const areaOf = (item) => (Object.hasOwn(BUILDINGS, item) ? 'building' : Object.hasOwn(MIRACLES, item) ? 'miracle' : 'ability');
/** Tribute, undefined: not for sale (yet) */
export const priceFor = (item) => priceOf(item) ?? BUILDINGS[item]?.tribute ?? MIRACLES[item]?.tribute;
export const itemName = (item) => { const k = `${areaOf(item)}.${item}`; return has(k) ? t(k) : has(`ui.${k}`) ? t(`ui.${k}`) : item; };
export const itemText = (item) => { const k = `${areaOf(item)}.${item}.desc`; return has(k) ? t(k) : has(`ui.${k}`) ? t(`ui.${k}`) : ''; };
export const iconOf = (item) => ({ building: item, miracle: `m_${item}` }[areaOf(item)] ?? ({ 'hand.signs': 'sign', 'hand.several': 'several', 'hand.ghost': 'push' }[item] ?? (item.startsWith('hand.') ? 'hand' : item.startsWith('toy.') ? 'need_fun' : ICONS[item.split('.')[1]] ? item.split('.')[1] : `m_${item.split('.')[1]}`)));
