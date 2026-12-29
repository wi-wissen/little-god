// The pages of the special issue: id of the chapter (chapters.js) → { text, body }
import walkthrough from '../walkthrough/cover.js';
import beach from '../walkthrough/beach.js';
import cove from '../walkthrough/cove.js';
import fjell from '../walkthrough/fjell.js';
import highfjell from '../walkthrough/highfjell.js';
import blossom from '../walkthrough/blossom.js';
import lake from '../walkthrough/lake.js';
import black from '../walkthrough/black.js';
import lindra from '../walkthrough/lindra.js';
import { land } from '../walkthrough/land.js';
import guide from './cover.js';
import start from './start.js';
import hand from './hand.js';
import people from './people.js';
import goods from './goods.js';
import buildings from './buildings.js';
import impress from './impress.js';
import sides from './sides.js';
import creature from './creature.js';
import army from './army.js';
import miracles from './miracles.js';
import tribute from './tribute.js';
import gods from './gods.js';
import free from './free.js';
import az from './az.js';

export const BOOK_PAGES = { guide, 'guide-start': start, 'guide-hand': hand, 'guide-people': people, 'guide-goods': goods, 'guide-buildings': buildings, 'guide-impress': impress, 'guide-sides': sides, 'guide-creature': creature, 'guide-army': army, 'guide-miracles': miracles, 'guide-tribute': tribute, 'guide-gods': gods, 'guide-free': free, 'guide-index': az, walkthrough, 'walk-beach': land(beach), 'walk-cove': land(cove), 'walk-fjell': land(fjell), 'walk-highfjell': land(highfjell), 'walk-blossom': land(blossom), 'walk-lake': land(lake), 'walk-black': land(black), 'walk-lindra': land(lindra) };
