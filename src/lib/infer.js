// Works out what an opponent's Pokémon is likely to be running from what has been recorded:
// how much damage it took and dealt, and who moved before whom.
//
// It starts from a pool of realistic spreads (common sets count most, plus a grid of others),
// then keeps the ones that explain every result.
import { M, NAT, P, SETS } from './season.js';
import { range, sum } from './util.js';
import { abil, formOf, hit, setsFor, speed, stats } from './pokemon.js';
import { dm } from './synergy.js';
import { fieldFor, lonelySpread } from './battle.js';

export const HITS_DEF = ['psyshock', 'psystrike', 'secretsword'];
export const NATURE_FOR = {
  1: ['Lonely', 'Serious', 'Adamant'],
  2: ['Hasty', 'Serious', 'Bold'],
  3: ['Mild', 'Serious', 'Modest'],
  4: ['Naive', 'Serious', 'Calm'],
  5: ['Brave', 'Serious', 'Timid'],
};
// Natures that lower the stat being tested; the raised stat does not matter for a single-stat test.
NATURE_FOR[1][0] = 'Bold';
NATURE_FOR[3][0] = 'Adamant';
export const natureClass = (nature, i) => {
  const n = NAT[nature];
  return n.up === n.dn ? 1 : n.up === i ? 2 : n.dn === i ? 0 : 1;
};
const MISFIT = 1e-4; // how much a set that contradicts a result still counts

// ---------- the pool ----------
/** 1 for Attack, 3 for Sp. Atk. */
function attackStat(m) {
  const v = dm(m);
  const phys = v.filter((x) => M[x].c === 'P').length;
  if (v.length && phys * 2 !== v.length) return phys * 2 > v.length ? 1 : 3;
  const s = formOf(m).s;
  return s[1] >= s[3] ? 1 : 3;
}
const spreadOf = (hp, atk, main, def, spd, spe) => {
  const v = [hp, 0, def, 0, spd, spe];
  v[main] = atk;
  return v;
};

function buildPool(foe) {
  const main = attackStat(foe);
  const sets = setsFor(foe.p, 'D');
  const generic =
    main === 1
      ? ['Adamant', 'Jolly', 'Impish', 'Careful', 'Brave']
      : ['Modest', 'Timid', 'Bold', 'Calm', 'Quiet'];
  const natures = {};
  generic.forEach((n, i) => {
    natures[n] = [0.12, 0.12, 0.06, 0.06, 0.04][i];
  });
  sets.forEach((s) => {
    natures[s.nat] = (natures[s.nat] || 0) + 0.6 / sets.length;
  });
  const list = Object.entries(natures);

  const pool = [];
  const known = [
    ...sets.map((s) => ({ sp: s.sp, nat: s.nat, name: s.label, w: 6 / sets.length })),
    { sp: foe.sp, nat: foe.nat, name: 'The set you entered', w: 2 },
  ];
  for (const s of known) {
    const same = pool.find((x) => x.nat === s.nat && x.sp.join() === [...s.sp].join());
    if (same) same.w += s.w;
    else pool.push({ sp: [...s.sp], nat: s.nat, name: s.name, w: s.w });
  }
  const standard = [
    ['Fast attacker', spreadOf(2, 32, main, 0, 0, 32)],
    ['Bulky attacker', spreadOf(32, 32, main, 2, 0, 0)],
    ['Bulky, Defense', spreadOf(32, 0, main, 32, 2, 0)],
    ['Bulky, Sp. Def', spreadOf(32, 0, main, 2, 32, 0)],
    ['Balanced bulk', spreadOf(32, 0, main, 17, 17, 0)],
    ['Fast and bulky', spreadOf(32, 0, main, 2, 0, 32)],
  ];
  for (const [name, sp] of standard) for (const [nat, w] of list) pool.push({ sp, nat, name, w: 0.5 * w });

  const grid = [];
  const steps = range(9).map((i) => i * 4);
  for (const hp of steps)
    for (const def of steps)
      for (const spd of steps) {
        const rest = 66 - hp - def - spd;
        if (rest < 0) continue;
        const a = Math.min(32, rest);
        for (const [atk, spe] of [
          [a, Math.min(32, rest - a)],
          [Math.min(32, rest - a), a],
          [Math.min(32, rest >> 1), Math.min(32, rest >> 1)],
        ])
          grid.push(spreadOf(hp, atk, main, def, spd, spe));
      }
  for (const sp of grid)
    for (const [nat, w] of list) pool.push({ sp, nat, name: '', w: (2.5 * w) / grid.length });
  return { pool, main };
}

function itemPool(foe, known, main) {
  if (known) return [[foe.i, 1]];
  const w = { [foe.i]: 0.25 };
  const add = (i, x) => {
    w[i] = (w[i] || 0) + x;
  };
  const sets = SETS.filter((s) => s.p === foe.p);
  sets.forEach((s) => add(s.i, 0.5 / sets.length));
  [
    ['Sitrus Berry', 0.06],
    ['Assault Vest', 0.05],
    ['Life Orb', 0.05],
    ['Choice Scarf', 0.05],
    [main === 1 ? 'Choice Band' : 'Choice Specs', 0.04],
  ].forEach(([i, x]) => add(i, x));
  return Object.entries(w);
}

// ---------- the evidence ----------
/** Every possible damage number for one hit, lowest first. Multi-hit moves are added up. */
export function rollsOf(h) {
  const d = h.r.damage;
  if (typeof d === 'number') return { rolls: [d] };
  if (typeof d[0] === 'number') return { rolls: d };
  return { rolls: range(d[0].length).map((i) => sum(d.map((one) => one[i]))), many: true };
}
/** The chance of seeing a loss of `lost` HP, give or take `slack`. */
function chance({ rolls, many }, lost, slack, fainted) {
  if (fainted) return rolls.filter((r) => r >= lost - slack).length / rolls.length;
  const near = rolls.filter((r) => Math.abs(r - lost) <= slack).length;
  if (near) return near / rolls.length;
  // Added-up multi-hit rolls leave gaps, so anything between the ends still counts a little.
  return many && lost >= rolls[0] - slack && lost <= rolls.at(-1) + slack ? 0.03 : 0;
}

function priority(e, m) {
  if (!e.mv) return 0;
  const v = M[e.mv];
  const b = e.before[e.w][e.k];
  const a = abil(formOf(m, b), m);
  let p = v.pr;
  if (a === 'Prankster' && v.c === '-') p += 1;
  if (a === 'Gale Wings' && v.t === 'Flying' && b.hp >= 100) p += 1;
  if (e.mv === 'grassyglide' && e.before.t === 'Grassy') p += 1;
  return p;
}

/** Pairs of one of yours and one of theirs that moved in the same turn at the same priority. */
export function orderFacts(log, mine, foes) {
  const facts = [];
  const list = (w) => (w === 'me' ? mine : foes);
  const moves = log.filter((e) => e.kind === 'move' && list(e.w)[e.s]?.p === e.p);
  moves.forEach((a, i) => {
    for (const b of moves.slice(i + 1)) {
      if (b.turn !== a.turn) break;
      if (a.w === b.w) continue;
      // b must have been on the field, waiting to move, when a moved.
      if (a.before[b.w][b.k].s !== b.s) continue;
      if (moves.some((e) => e.turn === a.turn && e.id < b.id && e.id !== a.id && e.w === b.w && e.s === b.s))
        continue;
      if (priority(a, list(a.w)[a.s]) !== priority(b, list(b.w)[b.s])) continue;
      const [me, foe] = a.w === 'me' ? [a, b] : [b, a];
      facts.push({
        turn: a.turn,
        id: b.id,
        me: me.s,
        foe: foe.s,
        mek: me.k,
        foek: foe.k,
        foeFirst: a.w === 'foe',
        at: a.before,
      });
    }
  });
  return facts;
}

/** What made that order: Trick Room, Tailwind, boosts and so on. */
export function describeConditions(at, fact) {
  const out = [];
  if (at.tr) out.push('Trick Room');
  if (at.sm.tw) out.push('your Tailwind');
  if (at.sf.tw) out.push('their Tailwind');
  if (at.w) out.push(at.w);
  const mark = (b, who) => {
    if (b.b[4]) out.push(`${who} at ${b.b[4] > 0 ? '+' : '−'}${Math.abs(b.b[4])} Speed`);
    if (b.st === 'par') out.push(`${who} paralyzed`);
  };
  mark(at.me[fact.mek], 'yours');
  mark(at.foe[fact.foek], 'theirs');
  return out.length ? out.join(', ') : 'normal conditions';
}

/** One test per recorded result: test(item)(nature, points) gives how well a set explains it. */
function buildTests(slot, foe, mine, log, facts, f) {
  const tests = [];
  for (const e of log) {
    if (e.kind !== 'move' || !e.mv || M[e.mv].c === '-') continue;
    for (const h of e.hits) {
      if (h.left == null || (h.left >= h.from && h.lost == null)) continue;
      const fainted = h.left <= 0;
      const field = fieldFor(e.before, e.w, f);
      const single = lonelySpread(e.before, e, e.mv, f);
      const label = `${M[e.mv].name}, turn ${e.turn}`;

      if (e.w === 'me' && h.w === 'foe' && h.s === slot && h.p === foe.p && mine[e.s]?.p === e.p) {
        const i = M[e.mv].c === 'P' || HITS_DEF.includes(e.mv) ? 2 : 4;
        const maxHp = range(33).map((x) => formOf(foe, e.before.foe[h.k], true).s[0] + 75 + x);
        tests.push({
          label,
          build: (item) => {
            const rolls = NATURE_FOR[i].map((nat) =>
              range(33).map((x) => {
                const sp = [0, 0, 0, 0, 0, 0];
                sp[i] = x;
                const r = hit(
                  mine[e.s],
                  e.before.me[e.k],
                  { ...foe, i: item, nat, sp },
                  e.before.foe[h.k],
                  e.mv,
                  field,
                  e.crit,
                  single,
                  e.count,
                );
                return r ? rollsOf(r) : { rolls: [0] };
              }),
            );
            return (nature, sp) => {
              const max = maxHp[sp[0]];
              return chance(
                rolls[natureClass(nature, i)][sp[i]],
                ((h.from - h.left) / 100) * max,
                max / 100,
                fainted,
              );
            };
          },
        });
      }

      if (
        e.w === 'foe' &&
        e.s === slot &&
        e.p === foe.p &&
        h.w === 'me' &&
        mine[h.s]?.p === h.p &&
        e.mv !== 'foulplay'
      ) {
        const i = e.mv === 'bodypress' ? 2 : M[e.mv].c === 'P' ? 1 : 3;
        const max = stats(formOf(mine[h.s], e.before.me[h.k], true), mine[h.s])[0];
        const lost = h.lost ?? ((h.from - h.left) / 100) * max;
        tests.push({
          label,
          build: (item) => {
            const table = NATURE_FOR[i].map((nat) =>
              range(33).map((x) => {
                const sp = [0, 0, 0, 0, 0, 0];
                sp[i] = x;
                const r = hit(
                  { ...foe, i: item, nat, sp },
                  e.before.foe[e.k],
                  mine[h.s],
                  e.before.me[h.k],
                  e.mv,
                  field,
                  e.crit,
                  single,
                  e.count,
                );
                return r ? chance(rollsOf(r), lost, h.lost != null ? 0.5 : max / 100, fainted) : 0;
              }),
            );
            return (nature, sp) => table[natureClass(nature, i)][sp[i]];
          },
        });
      }
    }
  }
  for (const fact of facts) {
    if (fact.foe !== slot) continue;
    const { at } = fact;
    const my = speed(mine[fact.me], at.me[fact.mek], at.sm, at.w, at.t);
    tests.push({
      label: `Turn order, turn ${fact.turn}`,
      build: (item) => {
        const table = NATURE_FOR[5].map((nat) =>
          range(33).map((x) => {
            const their = speed(
              { ...foe, i: item, nat, sp: [0, 0, 0, 0, 0, x] },
              at.foe[fact.foek],
              at.sf,
              at.w,
              at.t,
            );
            if (their === my) return 0.5;
            return (their > my !== !!at.tr) === fact.foeFirst ? 1 : 0;
          }),
        );
        return (nature, sp) => table[natureClass(nature, 5)][sp[5]];
      },
    });
  }
  return tests;
}

// ---------- the answer ----------
const quantile = (pairs, q) => {
  const all = sum(pairs.map((p) => p[1]));
  let run = 0;
  for (const [v, w] of pairs) {
    run += w;
    if (run >= all * q) return v;
  }
  return pairs.at(-1)?.[0];
};

const cache = new Map();
/**
 * Estimate for the opponent in `slot`.
 * evidence: how many results were used. misfit: labels of results no legal set explains.
 * best: the opponent with its likeliest spread and item. top: the likeliest spreads.
 * ranges: likely final value of each stat, as { lo, hi, best }. speeds: possible Speed builds with weights.
 */
export function estimate(slot, foe, itemKnown, mine, log, facts, f) {
  const relevant = log.filter(
    (e) =>
      e.kind === 'move' &&
      ((e.s === slot && e.w === 'foe') || e.hits.some((h) => h.w === 'foe' && h.s === slot)),
  );
  const mineUsed = facts.filter((x) => x.foe === slot).map((x) => [x.id, x.me, x.foeFirst]);
  const key = JSON.stringify([
    slot,
    foe,
    itemKnown,
    f,
    relevant,
    mineUsed,
    relevant.length || mineUsed.length ? mine : 0,
  ]);
  if (cache.has(key)) return cache.get(key);

  const { pool, main } = buildPool(foe);
  const items = itemPool(foe, itemKnown, main);
  const tests = buildTests(slot, foe, mine, relevant, facts, f);
  let good = []; // [set, item, weight] for the sets that explain the most results
  let most = 0;
  for (const [item, itemWeight] of items) {
    const checks = tests.map((t) => t.build(item));
    for (const set of pool) {
      if (!tests.length && !set.name) continue; // the grid only matters once there are results
      let w = set.w * itemWeight;
      let passed = 0;
      for (const c of checks) {
        const p = c(set.nat, set.sp);
        if (p > 0) passed += 1;
        w *= Math.max(p, MISFIT);
      }
      if (passed < most) continue;
      if (passed > most) {
        most = passed;
        good = [];
      }
      good.push([set, item, w]);
    }
  }
  const total = sum(good.map((x) => x[2]));

  // Which results the best sets fail to explain, if any.
  let misfit = [];
  if (most < tests.length) {
    const top = good.reduce((a, b) => (b[2] > a[2] ? b : a));
    misfit = tests.filter((t) => t.build(top[1])(top[0].nat, top[0].sp) <= 0).map((t) => t.label);
  }

  const bySet = new Map();
  const byItem = {};
  const bySpeed = new Map();
  for (const [set, item, w] of good) {
    bySet.set(set, (bySet.get(set) || 0) + w);
    byItem[item] = (byItem[item] || 0) + w / total;
    const k = `${natureClass(set.nat, 5)}|${set.sp[5]}|${item === 'Choice Scarf' || item === 'Iron Ball' ? item : ''}`;
    bySpeed.set(k, (bySpeed.get(k) || 0) + w / total);
  }
  const ranked = [...bySet].sort((a, b) => b[1] - a[1]);
  const [bestSet] = ranked[0];
  const bestItem = good.filter((x) => x[0] === bestSet).reduce((a, b) => (b[2] > a[2] ? b : a))[1];
  const best = tests.length ? { ...foe, sp: bestSet.sp, nat: bestSet.nat, i: bestItem } : foe;

  const base = P[foe.p];
  const bestStats = stats(base, best);
  const finals = ranked.map(([set, w]) => [stats(base, set), w]);
  const ranges = range(6).map((i) => {
    const pairs = finals.map(([s, w]) => [s[i], w]).sort((a, b) => a[0] - b[0]);
    return { lo: quantile(pairs, 0.05), hi: quantile(pairs, 0.95), best: bestStats[i] };
  });
  const out = {
    evidence: tests.length,
    misfit,
    best,
    main,
    ranges,
    top: ranked.slice(0, 3).map(([s, w]) => ({ sp: s.sp, nat: s.nat, name: s.name, share: w / total })),
    items: Object.entries(byItem)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3),
    speeds: [...bySpeed].map(([k, w]) => {
      const [c, sp, i] = k.split('|');
      return { nat: NATURE_FOR[5][c], sp: Number(sp), i, w };
    }),
  };
  if (cache.size > 200) cache.clear();
  cache.set(key, out);
  return out;
}

/**
 * Chance that your Pokémon moves first. at: { me, foe } active Pokémon states or null,
 * sides sm and sf, weather w, terrain t and Trick Room tr.
 */
export function firstChance(m, foe, est, at) {
  const mySpeed = speed(m, at.me, at.sm, at.w, at.t);
  let p = 0;
  for (const s of est.speeds) {
    const v = speed({ ...foe, nat: s.nat, sp: [0, 0, 0, 0, 0, s.sp], i: s.i }, at.foe, at.sf, at.w, at.t);
    p += s.w * (v === mySpeed ? 0.5 : mySpeed > v !== !!at.tr ? 1 : 0);
  }
  return p;
}

/** The opponents as the damage table should see them: best estimate, with revealed moves first. */
export function readFoes(B, foes, mine, f, useEstimates) {
  const facts = orderFacts(B.log, mine, foes);
  const list = foes.map((foe, slot) => {
    if (!foe) return null;
    const seen = B.seen[slot] || { mv: [], item: false };
    const est = estimate(slot, foe, seen.item, mine, B.log, facts, f);
    const mv = [...seen.mv, ...foe.mv.filter((v) => v && !seen.mv.includes(v))].slice(0, 4);
    return { est, seen, member: { ...(useEstimates ? est.best : foe), mv } };
  });
  return { facts, list };
}
