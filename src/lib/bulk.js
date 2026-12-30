// Works backwards from damage you saw to the Stat Points the target may have.
import { M } from './season.js';
import { range } from './util.js';
import { formOf, hit } from './pokemon.js';
import { fieldFor } from './battle.js';
import { HITS_DEF, NATURE_FOR, estimate, rollsOf } from './infer.js';

/** 2 for Defense, 4 for Sp. Def: the stat a move tests. */
export const testedStat = (mv) => (M[mv].c === 'P' || HITS_DEF.includes(mv) ? 2 : 4);
/** Shown percentages are rounded, so anything this close counts as a match. */
const CLOSE = 1;

const copy = (x) => JSON.parse(JSON.stringify(x));

/** Remembers a result: your current attacker and conditions, the move, and the percent it did. */
export function record(calc, mv, pct) {
  const { B } = calc;
  calc.seen.push({
    id: (calc.seen.at(-1)?.id || 0) + 1,
    slot: calc.at.foe,
    p: calc.foe[0].p,
    by: copy(calc.me[0]),
    mv,
    pct,
    crit: !!B.crit,
    f: calc.f,
    single: calc.f === 'D' && !!calc.one,
    count: calc.hits[mv] || 0,
    at: copy({ me: B.me[0], foe: B.foe[0], w: B.w, t: B.t, tr: B.tr, grav: B.grav, sm: B.sm, sf: B.sf }),
  });
}

/** The results that belong to the target on screen. */
export const seenFor = (calc) => calc.seen.filter((x) => x.slot === calc.at.foe && x.p === calc.foe[0].p);

/** off[nature][points][hp]: how far, in percent, the nearest roll is from what was seen. */
function misses(x, foe) {
  const i = testedStat(x.mv);
  const field = fieldFor(x.at, 'me', x.f);
  const base = formOf(foe, x.at.foe, true).s[0] + 75;
  const from = x.at.foe.hp;
  return NATURE_FOR[i].map((nat) =>
    range(33).map((points) => {
      const sp = [0, 0, 0, 0, 0, 0];
      sp[i] = points;
      const h = hit(x.by, x.at.me, { ...foe, nat, sp }, x.at.foe, x.mv, field, x.crit, x.single, x.count);
      const { rolls } = h ? rollsOf(h) : { rolls: [0] };
      return range(33).map((hp) => {
        const of = (r) => (r / (base + hp)) * 100;
        // Knocking it out only says the damage was at least that much.
        if (x.pct >= from) return Math.max(0, from - of(rolls.at(-1)));
        return Math.min(...rolls.map((r) => Math.abs(of(r) - x.pct)));
      });
    }),
  );
}

/**
 * For each defensive stat that was tested: which points in it fit, at each HP investment and nature.
 * exact is false when nothing legal matches and the closest is shown instead, off by `miss` percent.
 */
export function defenceFits(results, foe) {
  return [2, 4].flatMap((stat) => {
    const mine = results.filter((x) => testedStat(x.mv) === stat);
    if (!mine.length) return [];
    const all = mine.map((x) => misses(x, foe));
    const worst = (n, points, hp) => Math.max(...all.map((a) => a[n][points][hp]));
    let miss = Infinity;
    for (const n of range(3))
      for (const pts of range(33)) for (const hp of range(33)) miss = Math.min(miss, worst(n, pts, hp));
    const limit = Math.max(CLOSE, miss + 0.05);
    const rows = range(9).map((k) => {
      const hp = k * 4;
      const cells = range(3).map((n) => {
        const ok = range(33).filter((pts) => worst(n, pts, hp) <= limit);
        return ok.length ? { lo: ok[0], hi: ok.at(-1) } : null;
      });
      return { hp, cells };
    });
    return [{ stat, exact: miss <= CLOSE, miss, rows }];
  });
}

/** The likeliest full sets, from common spreads and a grid of others. */
export function likelySets(results, foe) {
  const slot = 0;
  const log = results.map((x, i) => {
    // A second target on the field keeps spread moves at their doubles strength.
    const beside = x.single ? { s: -1, hp: 0 } : { s: 5, hp: 100 };
    return {
      id: i + 1,
      turn: i + 1,
      kind: 'move',
      w: 'me',
      k: 0,
      s: i,
      p: x.by.p,
      mv: x.mv,
      crit: x.crit,
      count: x.count,
      hits: [
        {
          w: 'foe',
          k: 0,
          s: slot,
          p: foe.p,
          from: x.at.foe.hp,
          left: Math.max(0, x.at.foe.hp - x.pct),
          lost: null,
        },
      ],
      before: { ...x.at, me: [x.at.me, { s: -1, hp: 0 }], foe: [x.at.foe, beside] },
    };
  });
  return estimate(
    slot,
    foe,
    false,
    results.map((x) => x.by),
    log,
    [],
    results.at(-1).f,
  );
}
