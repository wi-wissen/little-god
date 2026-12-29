// mission.py of land 4 has to say exactly what its table (highfjellTable.js) says.
import { expect, it } from 'vitest';
import { LANDS } from '../../../src/sim/lands/index.js';
import { HIGHFJELL } from './highfjellTable.js';
import { sameTable } from './helper.js';

it('land 4 as a script says what its table said', () => { sameTable(LANDS.highfjell.table, HIGHFJELL); expect(LANDS.highfjell.script.on).toBe(false); });
