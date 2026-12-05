// The eight roamer species: which published animal each one is, which engine file draws it, and how
// it behaves in the roam world. Parks are never listed here: they come from the published data (ROAM-1).
import extentsJson from '../../vendor/characters/extents.json';
import { SPECIES as ROAM_SPECIES, type RoamSpecies } from '../../vendor/characters/roam/roam.js';

export interface Box {
  /** px from the feet point at map size: ahead of the animal, behind it, above and below the ground line */
  fwd: number;
  back: number;
  up: number;
  down: number;
}
interface Extents {
  size: number;
  special: string;
  specialSeconds: number;
  /** everything drawn while it walks, stands or plays a small idle */
  base: Box;
  /** the body alone, without tail, trunk or train, standing and walking */
  body: Box;
  specialBox: Box;
  glideBox?: Box;
}
const EXTENTS = extentsJson as Record<string, Extents>;

// Species files are fetched one by one, only for species that are about to show.
const DATA_URLS = import.meta.glob<string>('../../vendor/characters/data/*.json', { query: '?url', import: 'default', eager: true });
const dataUrl = (engine: string) => DATA_URLS[`../../vendor/characters/data/${engine}.json`];

export interface RoamerDef {
  /** animal slug in the published data */
  slug: string;
  /** species file in src/vendor/characters/data */
  engine: string;
  url: string;
  /** height on the map in px (the purple frog is 32, the others 48) */
  size: number;
  extents: Extents;
  /** the roam world's own entry for this species: speed, pauses, forest, months */
  world: RoamSpecies;
  /** share of eligible wander legs flown as a glide (hornbill) */
  glideShare: number;
  /** the signature clip is rare and has its own timer (peafowl's fan) */
  rareSpecial: boolean;
}

/** Seconds a roamer must have left to stand before its signature clip may start (the clip, plus coming to rest). */
export const SPECIAL_LEAD = 1.6;

// slug in the published data -> [engine file, name in the roam world's own table]
const LINKS: Record<string, [string, string]> = {
  'asian-elephant': ['elephant', 'Asian elephant'],
  gaur: ['gaur', 'Gaur'],
  'nilgiri-tahr': ['tahr', 'Nilgiri tahr'],
  'lion-tailed-macaque': ['macaque', 'Lion-tailed macaque'],
  'malabar-giant-squirrel': ['squirrel', 'Malabar giant squirrel'],
  'indian-peafowl': ['peafowl', 'Indian peafowl'],
  'great-hornbill': ['hornbill', 'Great hornbill'],
  'purple-frog': ['purplefrog', 'Purple frog'],
};

// How long an idle lasts, in seconds, and what it may be: 'idle' lets the engine pick small idles,
// 'special' plays the signature clip when there is time and room for it. The upper end of each range
// is long enough for the signature clip to finish.
const IDLE: Record<string, { idle: [number, number]; idles: string[] }> = {
  elephant: { idle: [7, 13], idles: ['idle', 'special'] },
  gaur: { idle: [5, 9], idles: ['idle', 'special'] },
  tahr: { idle: [5, 9], idles: ['idle', 'special'] },
  macaque: { idle: [7, 14], idles: ['idle', 'special'] },
  squirrel: { idle: [4, 7.5], idles: ['idle', 'special'] },
  hornbill: { idle: [4, 8], idles: ['idle', 'special'] },
  // The fan is not an idle kind: it runs on its own timer (fan.ts), a few minutes apart.
  peafowl: { idle: [8, 18], idles: ['idle'] },
  purplefrog: { idle: [5, 10], idles: ['idle', 'idle', 'special'] },
};

export const ROAMERS: Record<string, RoamerDef> = Object.fromEntries(
  Object.entries(LINKS)
    .filter(([, [engine, name]]) => EXTENTS[engine] && ROAM_SPECIES[name] && dataUrl(engine))
    .map(([slug, [engine, name]]) => {
      const extents = EXTENTS[engine];
      const def: RoamerDef = {
        slug,
        engine,
        url: dataUrl(engine),
        size: extents.size,
        extents,
        world: { ...ROAM_SPECIES[name], id: engine, ...IDLE[engine] },
        glideShare: extents.glideBox ? 0.75 : 0,
        rareSpecial: engine === 'peafowl',
      };
      return [slug, def];
    }),
);

/** The species table the roam world runs on, keyed by animal slug. */
export const WORLD_SPECIES: Record<string, RoamSpecies> = Object.fromEntries(Object.entries(ROAMERS).map(([slug, d]) => [slug, d.world]));

/**
 * The one box the roam world keeps clear of pins, labels and controls, and wholly on Kerala's ground:
 * the body of the largest species in season, whichever way it faces, at full map size. A tail or a
 * trunk may reach past it (it is drawn under the pins). Signature clips and the glide reach much
 * further; the runtime checks their own whole boxes before it lets them start.
 */
export function bodyBox(month: number): { w: number; h: number } {
  let half = 20;
  let up = 30;
  for (const d of Object.values(ROAMERS)) {
    if (!inSeason(d, month)) continue;
    half = Math.max(half, d.extents.body.fwd, d.extents.body.back);
    up = Math.max(up, d.extents.body.up);
  }
  return { w: half * 2, h: up };
}

/** Does the species show in this month (1 to 12)? The purple frog roams from June to September. */
export function inSeason(def: RoamerDef, month: number): boolean {
  return !def.world.months || def.world.months.includes(month);
}
