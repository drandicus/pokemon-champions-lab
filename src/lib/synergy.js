// What each Pokémon does for the team, which ones work together, and legality checks.
import { P, M } from './season.js';
import { sum } from './util.js';
import { WE, TE, abil, formOf, megaOf, mtype, speed, takes } from './pokemon.js';

export const has = (m, ...k) => k.find((x) => m.mv.includes(x)),
  abs = (m) => [m.a, abil(formOf(m), m)],
  isA = (m, ...k) => abs(m).some((a) => k.includes(a)),
  dm = (m) => m.mv.filter((v) => v && M[v].c !== '-');
export const names = (m, k) => k.map((x) => (m.mv.includes(x) ? M[x].name : '')).filter(Boolean)[0] || '';
export const mvr =
  (...k) =>
  (m) =>
    names(m, k);
export const pri = (m) => {
  const v = dm(m).find((v) => (M[v].pr > 0 || v === 'grassyglide') && v !== 'fakeout');
  return v ? M[v].name : '';
};
export const setup = mvr(
  'swordsdance',
  'nastyplot',
  'calmmind',
  'dragondance',
  'quiverdance',
  'bulkup',
  'bellydrum',
  'shellsmash',
  'growth',
  'coil',
  'irondefense',
  'shiftgear',
  'agility',
  'rockpolish',
  'acidarmor',
  'curse',
  'tidyup',
  'victorydance',
  'clangoroussoul',
  'cosmicpower',
  'amnesia',
  'workup',
  'honeclaws',
);
export const ROLES = {
  D: [
    ['Fake Out', 'Buys a free turn', mvr('fakeout'), 3],
    [
      'Speed control',
      'Tailwind, Trick Room or speed drops',
      mvr(
        'tailwind',
        'trickroom',
        'icywind',
        'electroweb',
        'thunderwave',
        'bulldoze',
        'rocktomb',
        'scaryface',
      ),
      4,
    ],
    ['Redirection', 'Pulls attacks away from a partner', mvr('followme', 'ragepowder'), 2],
    [
      'Attack drops',
      'Softens physical hits',
      (m) =>
        isA(m, 'Intimidate')
          ? 'Intimidate'
          : names(m, [
              'snarl',
              'partingshot',
              'charm',
              'willowisp',
              'faketears',
              'nobleroar',
              'breakingswipe',
              'lunge',
              'strugglebug',
              'chillingwater',
            ]),
      2.5,
    ],
    [
      'Spread damage',
      'Hits both opponents',
      (m) => {
        const v = dm(m).find((v) => /^allAdjacent/.test(M[v].tg));
        return v ? M[v].name : '';
      },
      3,
    ],
    ['Priority attack', 'Finishes foes before they move', pri, 2.5],
    [
      'Pivoting',
      'Switches out while acting',
      mvr('uturn', 'voltswitch', 'partingshot', 'flipturn', 'teleport', 'chillyreception'),
      1.5,
    ],
    [
      'Weather or terrain',
      'Sets the conditions',
      (m) =>
        abs(m)
          .map((a) => (WE[a] || TE[a] ? a : ''))
          .find(Boolean) ||
        names(m, [
          'raindance',
          'sunnyday',
          'sandstorm',
          'snowscape',
          'grassyterrain',
          'electricterrain',
          'psychicterrain',
          'mistyterrain',
        ]),
      1.5,
    ],
    ['Setup', 'Can snowball if left alone', setup, 1],
    [
      'Disruption',
      'Taunt, Encore, sleep and similar',
      mvr(
        'taunt',
        'encore',
        'spore',
        'sleeppowder',
        'hypnosis',
        'yawn',
        'disable',
        'imprison',
        'quash',
        'haze',
        'clearsmog',
        'superfang',
        'knockoff',
      ),
      1.5,
    ],
  ],
  S: [
    [
      'Entry hazards',
      'Chip damage on every switch',
      mvr('stealthrock', 'spikes', 'toxicspikes', 'stickyweb'),
      3,
    ],
    [
      'Hazard removal',
      'Clears your side',
      mvr('rapidspin', 'defog', 'mortalspin', 'tidyup', 'courtchange'),
      2,
    ],
    ['Setup', 'Can sweep after one free turn', setup, 3],
    ['Priority attack', 'Finishes foes before they move', pri, 2.5],
    [
      'Pivoting',
      'Keeps momentum on switches',
      mvr('uturn', 'voltswitch', 'partingshot', 'flipturn', 'teleport', 'chillyreception'),
      2.5,
    ],
    [
      'Reliable recovery',
      'Stays healthy over a long game',
      mvr(
        'recover',
        'roost',
        'softboiled',
        'slackoff',
        'synthesis',
        'moonlight',
        'morningsun',
        'milkdrink',
        'shoreup',
        'strengthsap',
        'rest',
        'wish',
        'leechseed',
      ),
      2,
    ],
    [
      'Status',
      'Cripples a switch-in',
      mvr('willowisp', 'thunderwave', 'toxic', 'yawn', 'sleeppowder', 'spore', 'hypnosis', 'nuzzle'),
      2,
    ],
    [
      'Speed boost',
      'Outruns faster foes',
      (m) =>
        m.i === 'Choice Scarf'
          ? 'Choice Scarf'
          : isA(m, 'Speed Boost')
            ? 'Speed Boost'
            : names(m, ['stickyweb', 'trickroom', 'tailwind', 'agility', 'rockpolish']),
      1.5,
    ],
  ],
};
export const T1 = (m, t) => dm(m).some((v) => mtype(v, m) === t),
  nm = (m) => P[m.p].name,
  off = (m) => {
    const s = formOf(m).s;
    return Math.max(s[1], s[3]);
  };
export const set = (m, w) =>
  abs(m).some((a) => WE[a] === w || TE[a] === w) ||
  has(
    m,
    {
      Rain: 'raindance',
      Sun: 'sunnyday',
      Sand: 'sandstorm',
      Snow: 'snowscape',
      Grassy: 'grassyterrain',
      Electric: 'electricterrain',
      Psychic: 'psychicterrain',
      Misty: 'mistyterrain',
    }[w],
  );
export const airborne = (m) => takes('Ground', m) === 0,
  fast = (m) => speed(m, null, null);
export const why = (...p) => p.filter(Boolean).join(', ');
// [name, giver test, receiver test returning a reason, weight, only in this format]
export const COMBO = [
  [
    'Rain',
    (m) => set(m, 'Rain'),
    (m) =>
      why(
        isA(m, 'Swift Swim') && 'doubles its Speed with Swift Swim',
        has(m, 'hurricane', 'thunder', 'bleakwindstorm') &&
          'gets perfect accuracy on ' + M[has(m, 'hurricane', 'thunder', 'bleakwindstorm')].name,
        has(m, 'electroshot') && 'fires Electro Shot in one turn',
        T1(m, 'Water') && 'hits 50% harder with Water moves',
      ),
    4,
  ],
  [
    'Sun',
    (m) => set(m, 'Sun'),
    (m) =>
      why(
        isA(m, 'Chlorophyll') && 'doubles its Speed with Chlorophyll',
        isA(m, 'Solar Power') && 'powers up with Solar Power',
        has(m, 'solarbeam', 'solarblade') && 'skips the charge turn on Solar moves',
        T1(m, 'Fire') && 'hits 50% harder with Fire moves',
      ),
    4,
  ],
  [
    'Sand',
    (m) => set(m, 'Sand'),
    (m) =>
      why(
        isA(m, 'Sand Rush') && 'doubles its Speed with Sand Rush',
        isA(m, 'Sand Force') && 'hits harder with Sand Force',
        formOf(m).t.includes('Rock') && 'gains 50% Sp. Def',
      ),
    4,
  ],
  [
    'Snow',
    (m) => set(m, 'Snow'),
    (m) =>
      why(
        isA(m, 'Slush Rush') && 'doubles its Speed with Slush Rush',
        has(m, 'auroraveil') && 'can set Aurora Veil',
        has(m, 'blizzard') && 'lands Blizzard every time',
        formOf(m).t.includes('Ice') && 'gains 50% Defense',
      ),
    3.5,
  ],
  [
    'Grassy Terrain',
    (m) => set(m, 'Grassy'),
    (m) =>
      why(
        has(m, 'grassyglide') && 'gets priority on Grassy Glide',
        T1(m, 'Grass') && 'hits 30% harder with Grass moves',
        takes('Ground', m) > 1 && 'takes half damage from Earthquake',
      ),
    2.5,
  ],
  [
    'Psychic Terrain',
    (m) => set(m, 'Psychic'),
    (m) =>
      why(
        has(m, 'expandingforce') && 'hits both foes with Expanding Force',
        T1(m, 'Psychic') && 'hits 30% harder with Psychic moves',
        setup(m) && 'can set up safe from priority',
      ),
    3,
  ],
  [
    'Electric Terrain',
    (m) => set(m, 'Electric'),
    (m) =>
      why(
        isA(m, 'Surge Surfer') && 'doubles its Speed',
        has(m, 'risingvoltage') && 'doubles Rising Voltage',
        T1(m, 'Electric') && 'hits 30% harder with Electric moves',
      ),
    3,
  ],
  [
    'Tailwind',
    (m) => has(m, 'tailwind'),
    (m) =>
      has(m, 'dragonenergy', 'eruption', 'waterspout')
        ? 'fires ' +
          M[has(m, 'dragonenergy', 'eruption', 'waterspout')].name +
          ' at full power before taking damage'
        : off(m) >= 110 && fast(m) <= 165 && dm(m).length > 2
          ? 'hits hard and outruns most of the field once its Speed doubles'
          : '',
    2.5,
    'D',
  ],
  [
    'Trick Room',
    (m) => has(m, 'trickroom'),
    (m) =>
      formOf(m).s[5] <= 65 && off(m) >= 95 && dm(m).length > 1
        ? 'is slow and strong, so it moves first in Trick Room'
        : '',
    3.5,
  ],
  [
    'Commander',
    (m) => m.p.startsWith('tatsugiri') && m.a === 'Commander',
    (m) => (m.p === 'dondozo' ? 'gets +2 to every stat when Tatsugiri jumps in its mouth' : ''),
    7,
    'D',
  ],
  [
    'Redirection',
    (m) => has(m, 'followme', 'ragepowder'),
    (m) =>
      setup(m)
        ? 'gets a safe turn for ' + setup(m)
        : has(m, 'trickroom')
          ? 'gets Trick Room up safely'
          : has(m, 'dragonenergy', 'eruption', 'waterspout')
            ? 'keeps full HP for its strongest move'
            : '',
    3,
    'D',
  ],
  [
    'Fake Out support',
    (m) => has(m, 'fakeout'),
    (m) =>
      setup(m) ? 'gets a free turn for ' + setup(m) : has(m, 'trickroom') ? 'gets Trick Room up safely' : '',
    2,
    'D',
  ],
  [
    'Safe Earthquake',
    (m) => has(m, 'earthquake'),
    (m) => (airborne(m) ? "takes nothing from a partner's Earthquake" : ''),
    1.5,
    'D',
  ],
  [
    'Beat Up',
    (m) => has(m, 'beatup'),
    (m) => (isA(m, 'Justified') ? 'gains Attack for every Beat Up hit through Justified' : ''),
    5,
    'D',
  ],
  [
    'Safe Discharge',
    (m) => has(m, 'discharge'),
    (m) => (takes('Electric', m) === 0 ? "is immune to a partner's Discharge" : ''),
    2,
    'D',
  ],
  [
    'Safe Surf',
    (m) => has(m, 'surf'),
    (m) => (takes('Water', m) === 0 ? "is immune to a partner's Surf" : ''),
    2,
    'D',
  ],
  [
    'Helping Hand',
    (m) => has(m, 'helpinghand') || isA(m, 'Friend Guard'),
    (m) => (off(m) >= 125 && dm(m).length > 2 ? 'turns the extra support into knockouts' : ''),
    1.2,
    'D',
  ],
  [
    'Hazards',
    (m) => has(m, 'stealthrock', 'spikes', 'stickyweb'),
    (m) => (setup(m) ? 'sweeps more easily once foes are worn down' : ''),
    2,
    'S',
  ],
  [
    'Pivot in',
    (m) => has(m, 'uturn', 'voltswitch', 'partingshot', 'flipturn'),
    (m) => (setup(m) && off(m) >= 120 ? 'can be brought in safely to set up' : ''),
    1.5,
    'S',
  ],
];
export function combos(a, b, f) {
  const o = [];
  for (const [n, g, r, w, only] of COMBO) {
    if (only && only !== f) continue;
    for (const [x, y] of [
      [a, b],
      [b, a],
    ])
      if (g(x)) {
        const t = r(y);
        if (t) o.push({ n, x, y, t, w });
      }
  }
  return o;
}
export function clashes(ms, f) {
  const o = [],
    w = [
      ...new Set(
        ms.flatMap((m) =>
          abs(m)
            .map((a) => WE[a])
            .filter(Boolean),
        ),
      ),
    ];
  if (w.length > 1) o.push(`${w.join(' and ')} setters overwrite each other's weather.`);
  const tr = ms.filter((m) => abs(m).some((a) => TE[a]));
  if (new Set(tr.map((m) => TE[abs(m).find((a) => TE[a])])).size > 1)
    o.push('Two terrain setters replace each other.');
  const ps = ms.find((m) => set(m, 'Psychic')),
    pr = ms.filter((m) => m !== ps && (has(m, 'fakeout') || pri(m)));
  if (ps && pr.length)
    o.push(
      `${nm(ps)}'s Psychic Terrain blocks priority from ${pr.map(nm).join(', ')} against grounded foes.`,
    );
  const gs = ms.find((m) => set(m, 'Grassy')),
    eq = ms.filter((m) => has(m, 'earthquake', 'bulldoze'));
  if (gs && eq.length)
    o.push(`${nm(gs)}'s Grassy Terrain halves Earthquake and Bulldoze from ${eq.map(nm).join(', ')}.`);
  if (f === 'D') {
    const e = ms.filter((m) => has(m, 'earthquake')),
      sf = ms.filter(airborne);
    if (e.length && !sf.some((s) => !e.includes(s) || e.length > 1))
      o.push(`No partner is immune to ${nm(e[0])}'s Earthquake, so pair it with Protect.`);
    if (ms.some((m) => has(m, 'tailwind')) && ms.some((m) => has(m, 'trickroom')))
      o.push('Tailwind and Trick Room pull in opposite directions. Pick one per game.');
  }
  const mg = ms.filter(megaOf);
  if (mg.length > 2)
    o.push(`${mg.length} Pokémon hold Mega Stones, but only one can Mega Evolve per battle.`);
  return o;
}
export function issues(ms) {
  const o = [],
    n = ms.filter(Boolean),
    d = (k, l) => {
      const s = {};
      n.forEach((m) => {
        const v = k(m);
        if (v) (s[v] = s[v] || []).push(nm(m));
      });
      Object.entries(s)
        .filter((e) => e[1].length > 1)
        .forEach((e) => o.push(l(e[0], e[1])));
    };
  d(
    (m) => P[m.p].n,
    (k, v) => `Only one ${v[0].split('-')[0]} is allowed.`,
  );
  d(
    (m) => m.i,
    (k, v) => `${v.join(' and ')} both hold ${k}.`,
  );
  n.forEach((m) => {
    const s = sum(m.sp);
    if (s > 66) o.push(`${nm(m)} has ${s} Stat Points; the limit is 66.`);
    else if (s < 66) o.push(`${nm(m)} has ${66 - s} Stat Points left.`);
    const e = m.mv.filter((x) => !x).length;
    if (e) o.push(`${nm(m)} has ${e} empty move slot${e > 1 ? 's' : ''}.`);
    if (!m.i) o.push(`${nm(m)} has no item.`);
    if (m.i === 'Assault Vest' && m.mv.some((v) => v && M[v].c === '-'))
      o.push(`${nm(m)} cannot use status moves with Assault Vest.`);
  });
  if (n.length < 6) o.push(`${6 - n.length} open slot${n.length < 5 ? 's' : ''}.`);
  return o;
}
