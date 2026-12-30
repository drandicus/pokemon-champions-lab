// Stats, forms, damage and one-on-one matchups. No React in here.
import * as calc from '../vendor/calc.js';
import { P, M, I, SETS, NAT, TYF, gen } from './season.js';
import { SN, SK, id, sum } from './util.js';

export const megaOf = (m) => {
  const x = I[id(m.i)];
  return (x && x.mega && x.mega[m.p]) || '';
};
export const forms = (m) => Object.values(P).filter((p) => p.of === m.p && (!p.stone || p.stone === id(m.i)));
export const formOf = (m, b, def) => {
  if (b && b.form) return P[b.form] || P[m.p];
  if (m.p === 'aegislash') return P[def ? 'aegislash' : 'aegislashblade'] || P[m.p];
  if (m.p === 'palafin') return P.palafinhero || P.palafin;
  return P[megaOf(m)] || P[m.p];
};
export const stats = (p, m) =>
  p.s.map((b, i) => {
    if (!i) return b + m.sp[0] + 75;
    const v = b + m.sp[i] + 20,
      n = NAT[m.nat] || {};
    return n.up === n.dn
      ? v
      : n.up === i
        ? Math.floor((v * 110) / 100)
        : n.dn === i
          ? Math.floor((v * 90) / 100)
          : v;
  });
export const abil = (p, m) => (p.of ? p.a[0] : m.a);
export const fix = (m) => {
  if (!m || !P[m.p] || P[m.p].of) return null;
  const p = P[m.p];
  return {
    p: m.p,
    a: p.a.includes(m.a) ? m.a : p.a[0],
    i: I[id(m.i)] ? I[id(m.i)].name : '',
    nat: NAT[m.nat] ? m.nat : 'Serious',
    sp: SN.map((_, i) => Math.max(0, Math.min(32, (m.sp && m.sp[i]) | 0))),
    mv: [0, 1, 2, 3].map((i) => {
      const k = id(m.mv && m.mv[i]);
      return p.m.includes(k) ? k : '';
    }),
  };
};
export const setsFor = (p, f) => {
  const a = SETS.filter((s) => s.p === p);
  return [...a.filter((s) => s.f === f), ...a.filter((s) => s.f !== f)];
};
export const fromSet = (s) => fix({ p: s.p, a: s.a, i: s.i, nat: s.nat, sp: s.sp, mv: s.mv });
export const fresh = (p, f) => {
  const s = setsFor(p, f)[0];
  return s ? fromSet(s) : fix({ p });
};
export const WE = {
    Drought: 'Sun',
    'Orichalcum Pulse': 'Sun',
    'Mega Sol': 'Sun',
    Drizzle: 'Rain',
    'Sand Stream': 'Sand',
    'Snow Warning': 'Snow',
  },
  TE = {
    'Grassy Surge': 'Grassy',
    'Electric Surge': 'Electric',
    'Hadron Engine': 'Electric',
    'Psychic Surge': 'Psychic',
    'Misty Surge': 'Misty',
  };
export const ON = [
  'Unburden',
  'Slow Start',
  'Stakeout',
  'Plus',
  'Minus',
  'Electromorphosis',
  'Flash Fire',
  'Analytic',
];
export const cn = (p) => (p.id === 'aegislash' ? 'Aegislash-Shield' : p.name);
let pc = new Map();
export function mk(m, b, def) {
  const p = formOf(m, b, def),
    key = JSON.stringify([m, b || 0, def && m.p === 'aegislash']);
  let c = pc.get(key);
  if (c) return c;
  const bo = (b ? b.b : [0, 0, 0, 0, 0]).slice(),
    ab = abil(p, m);
  if (!b && ab === 'Special Order') bo[2] = 1;
  const st = stats(p, m);
  c = new calc.Pokemon(gen, cn(p), {
    ability: ab,
    item: m.i || undefined,
    nature: m.nat,
    evs: Object.fromEntries(SK.map((k, i) => [k, m.sp[i]])),
    boosts: Object.fromEntries(SK.slice(1).map((k, i) => [k, bo[i]])),
    status: b ? b.st : '',
    curHP: Math.max(1, Math.round((st[0] * (b ? b.hp : 100)) / 100)),
    abilityOn: !!(b && b.on),
    alliesFainted: b ? b.ko : 0,
  });
  if (pc.size > 4000) pc = new Map();
  pc.set(key, c);
  return c;
}
/** single: a spread move with only one target left, which hits at full power. hits: for multi-hit moves. */
export function hit(am, ab, dm, db_, mv, fo, crit, single, hits) {
  const m = M[mv];
  if (!m || m.c === '-') return null;
  try {
    const a = mk(am, ab, false),
      d = mk(dm, db_, true);
    const x = new calc.Move(gen, m.name, {
      ability: a.ability,
      item: a.item,
      species: a.name,
      isCrit: !!crit,
      hits: hits || undefined,
      ...(single && { overrides: { target: 'normal' } }),
    });
    const r = calc.calculate(gen, a, d, x, new calc.Field(fo)),
      [lo, hi] = r.range(),
      max = d.maxHP();
    return { lo: (lo / max) * 100, hi: (hi / max) * 100, r, mv, name: m.name };
  } catch (e) {
    return null;
  }
}
export const SLOW = {
  hyperbeam: 0.5,
  gigaimpact: 0.5,
  frenzyplant: 0.5,
  blastburn: 0.5,
  hydrocannon: 0.5,
  rockwrecker: 0.5,
  meteorassault: 0.5,
  prismaticlaser: 0.5,
  focuspunch: 0.4,
  fakeout: 0.3,
  firstimpression: 0.6,
  explosion: 0.6,
  selfdestruct: 0.6,
  mistyexplosion: 0.6,
  steelbeam: 0.8,
  dreameater: 0.2,
  skyattack: 0.5,
  solarbeam: 0.9,
  futuresight: 0.4,
  lastrespects: 1,
};
export function best(a, d, fo) {
  let b = null;
  for (const v of a.mv) {
    const h = v && hit(a, null, d, null, v, fo);
    if (!h) continue;
    let k = ((h.lo + h.hi) / 2) * (M[v].acc ? M[v].acc / 100 : 1) * (SLOW[v] ?? 1);
    if (v === 'solarbeam' && fo.weather !== 'Sun') k *= 0.5;
    if (!b || k > b.k) b = { ...h, k, avg: (h.lo + h.hi) / 2 };
  }
  return b;
}
export const auto = (a, b, f) => {
  const s = [a, b].map((m) => abil(formOf(m), m)),
    w = [...new Set(s.map((x) => WE[x]).filter(Boolean))],
    t = [...new Set(s.map((x) => TE[x]).filter(Boolean))];
  return {
    gameType: f === 'D' ? 'Doubles' : 'Singles',
    weather: w.length === 1 ? w[0] : undefined,
    terrain: t.length === 1 ? t[0] : undefined,
  };
};
export function speed(m, b, sd, w, t) {
  const p = formOf(m, b),
    a = abil(p, m),
    k = b ? b.b[4] : 0;
  let v = stats(p, m)[5];
  v = Math.floor(k >= 0 ? (v * (2 + k)) / 2 : (v * 2) / (2 - k));
  let x = 1;
  if (sd && sd.tw) x *= 2;
  if (
    (a === 'Chlorophyll' && w === 'Sun') ||
    (a === 'Sand Rush' && w === 'Sand') ||
    (a === 'Swift Swim' && w === 'Rain') ||
    (a === 'Slush Rush' && w === 'Snow') ||
    (a === 'Surge Surfer' && t === 'Electric') ||
    (a === 'Unburden' && b && b.on)
  )
    x *= 2;
  else if (a === 'Quick Feet' && b && b.st) x *= 1.5;
  else if (a === 'Slow Start' && b && b.on) x *= 0.5;
  if (!(a === 'Unburden' && b && b.on)) {
    if (m.i === 'Choice Scarf') x *= 1.5;
    if (m.i === 'Iron Ball') x *= 0.5;
  }
  v = Math.round(v * x - 1e-6);
  if (b && b.st === 'par' && a !== 'Quick Feet') v = Math.floor(v / 2);
  return v;
}
let dc = new Map();
export function duel(a, b, f) {
  const key = JSON.stringify([a, b, f]);
  let r = dc.get(key);
  if (r) return r;
  const fo = auto(a, b, f),
    x = best(a, b, fo),
    y = best(b, a, fo),
    ka = x && x.k ? Math.ceil(100 / x.k) : 9,
    kb = y && y.k ? Math.ceil(100 / y.k) : 9,
    sa = speed(a, null, null, fo.weather, fo.terrain),
    sb = speed(b, null, null, fo.weather, fo.terrain),
    pa = x ? M[x.mv].pr : 0,
    pb = y ? M[y.mv].pr : 0,
    first = pa !== pb ? pa > pb : sa > sb;
  let s = ka < kb ? 1 : ka > kb ? -1 : sa === sb && pa === pb ? 0 : first ? 0.6 : -0.6;
  if (ka >= 4 && kb >= 4) s = 0;
  r = { s, x, y, ka, kb, sa, sb, first };
  if (dc.size > 9000) dc = new Map();
  dc.set(key, r);
  return r;
}

// ---------- type chart with abilities ----------
export const IMM = {
    Levitate: 'Ground',
    'Earth Eater': 'Ground',
    'Water Absorb': 'Water',
    'Storm Drain': 'Water',
    'Dry Skin': 'Water',
    'Flash Fire': 'Fire',
    'Well-Baked Body': 'Fire',
    'Volt Absorb': 'Electric',
    'Lightning Rod': 'Electric',
    'Motor Drive': 'Electric',
    'Sap Sipper': 'Grass',
  },
  HALF = {
    'Thick Fat': ['Fire', 'Ice'],
    Heatproof: ['Fire'],
    'Water Bubble': ['Fire'],
    'Purifying Salt': ['Ghost'],
  };
export const eff = (t, ts) => ts.reduce((x, d) => x * (TYF[d][t] ?? 1), 1);
export function takes(t, m) {
  const p = formOf(m, null, true),
    a = abil(p, m);
  if (IMM[a] === t || (t === 'Ground' && m.i === 'Air Balloon')) return 0;
  let x = eff(t, p.t);
  if (HALF[a] && HALF[a].includes(t)) x /= 2;
  if (a === 'Dry Skin' && t === 'Fire') x *= 1.25;
  if (a === 'Fluffy' && t === 'Fire') x *= 2;
  if (['Filter', 'Solid Rock', 'Prism Armor'].includes(a) && x > 1) x *= 0.75;
  if (a === 'Wonder Guard' && x <= 1) x = 0;
  return x;
}
export const ATE = {
  Pixilate: 'Fairy',
  Aerilate: 'Flying',
  Refrigerate: 'Ice',
  Galvanize: 'Electric',
  Dragonize: 'Dragon',
};
export const mtype = (v, m) => {
  const a = abil(formOf(m), m);
  return M[v].t === 'Normal' && ATE[a]
    ? ATE[a]
    : a === 'Liquid Voice' && /voice|song|noise|burst|clang/i.test(v)
      ? 'Water'
      : M[v].t;
};
