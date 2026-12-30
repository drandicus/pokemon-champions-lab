// The season's data. Everything is filled in once by loadSeason() before the app renders.
import { Generations } from '../vendor/calc.js';

export let P = {}; // Pokémon and forms by id
export let M = {}; // moves by id
export let I = {}; // items by id
export let A = {}; // abilities by name
export let NAT = {}; // natures by name
export let SETS = []; // common sets
export let TYPES = []; // the 18 types
export let TYF = {}; // defending type -> attacking type -> multiplier
export let META = {}; // regulation, dates, sources
export const gen = Generations.get(0); // 0 is Pokémon Champions

const byKey = (rows, key = 'id') => Object.fromEntries(rows.map((r) => [r[key], r]));

export async function loadSeason() {
  const files = ['species', 'moves', 'items', 'abilities', 'sets', 'natures', 'types', 'meta'];
  const [species, moves, items, abilities, sets, natures, types, meta] = await Promise.all(
    files.map(async (f) => {
      const r = await fetch(`data/${f}.json`);
      if (!r.ok) throw new Error(`data/${f}.json: ${r.status}`);
      return r.json();
    }),
  );
  P = byKey(species);
  M = byKey(moves);
  I = byKey(items);
  A = byKey(abilities, 'name');
  NAT = byKey(natures, 'name');
  SETS = sets;
  TYPES = types.map((t) => t.name);
  TYF = Object.fromEntries(types.map((t) => [t.name, t.from]));
  META = meta[0];
}
