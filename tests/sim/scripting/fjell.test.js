// mission.py of land 3 has to say exactly what its table (fjellTable.js) says.
import { expect, it } from 'vitest';
import { LANDS } from '../../../src/sim/lands/index.js';
import { FJELL } from './fjellTable.js';
import { sameTable } from './helper.js';

it('land 3 as a script says what its table said', () => { sameTable(LANDS.fjell.table, FJELL); expect(LANDS.fjell.script.on).toBe(false); });
