// Scores every common set as a possible teammate.
import { P, SETS, TYPES } from './season.js';
import { id, sum } from './util.js';
import { eff, fromSet, megaOf, mtype, takes } from './pokemon.js';
import { ROLES, clashes, combos, dm, nm } from './synergy.js';

const cache = new Map();
const built = (s) => cache.get(s) || (cache.set(s, fromSet(s)), cache.get(s));

/** members: six slots (null when empty). With a full team, looks for a replacement for `slot`. */
export function suggest(members, slot, f) {
  const full = members.every(Boolean);
  const out = full ? members[slot] : null;
  const ms = members.filter((m, i) => m && !(full && i === slot));
  const taken = new Set(ms.map((m) => P[m.p].n));
  const items = new Set(ms.map((m) => m.i));
  // How exposed the team is to each type: positive means more weak than resistant.
  const net = Object.fromEntries(
    TYPES.map((t) => [
      t,
      sum(
        ms.map((m) => {
          const x = takes(t, m);
          return x > 1 ? (x >= 4 ? 1.5 : 1) : x < 1 ? -1 : 0;
        }),
      ),
    ]),
  );
  const covered = new Set(TYPES.filter((t) => ms.some((m) => dm(m).some((v) => eff(mtype(v, m), [t]) > 1))));
  const missing = ROLES[f].filter((r) => !ms.some((m) => r[2](m)));
  const megas = ms.filter(megaOf).length;
  const clashCount = clashes(ms, f).length;
  const best = {};

  for (const s of SETS) {
    const p = P[s.p];
    if (taken.has(p.n) || (out && out.p === s.p)) continue;
    const c = built(s);
    const reasons = []; // [weight, text]
    let score = Math.log2(1 + (p.u || 0)) * 1.5 + (s.f === f ? 2 : 0);

    const patched = [];
    for (const t of TYPES) {
      const x = takes(t, c);
      const n = net[t];
      if (ms.length && n >= 1) {
        if (x < 1) {
          score += n * 1.6 * (x === 0 ? 1.3 : 1);
          patched.push([n, t]);
        } else if (x > 1) score -= n * 1.6;
      } else if (x > 1) score -= 0.35;
      else if (x < 1) score += 0.2;
    }
    if (patched.length) {
      patched.sort((a, b) => b[0] - a[0]);
      reasons.push([
        sum(patched.map((x) => x[0])) * 1.6,
        `Covers your weakness${patched.length > 1 ? 'es' : ''} to ${patched
          .slice(0, 4)
          .map((x) => x[1])
          .join(', ')}`,
      ]);
    }

    const fills = missing.filter((r) => r[2](c));
    if (fills.length) {
      const w = sum(fills.map((r) => r[3]));
      score += w;
      reasons.push([
        w,
        'Adds ' +
          fills
            .slice(0, 3)
            .map((r) => {
              const v = r[2](c);
              return r[0].toLowerCase() + (id(v) === id(r[0]) ? '' : ` (${v})`);
            })
            .join(', '),
      ]);
    }

    const cs = ms.flatMap((m) => combos(m, c, f)).sort((a, b) => b.w - a.w);
    if (cs[0]) {
      const w = sum(cs.slice(0, 3).map((z, i) => z.w / (i + 1)));
      const z = cs[0];
      score += w;
      reasons.push([
        w,
        z.y === c ? `${z.n} from ${nm(z.x)}: ${nm(c)} ${z.t}` : `Its ${z.n}: ${nm(z.y)} ${z.t}`,
      ]);
    }

    const newHits = TYPES.filter((t) => !covered.has(t) && dm(c).some((v) => eff(mtype(v, c), [t]) > 1));
    if (newHits.length) {
      score += newHits.length * 0.7;
      reasons.push([
        newHits.length * 0.7,
        `Hits ${newHits.slice(0, 4).join(', ')} for super-effective damage`,
      ]);
    }

    if (megaOf(c)) score -= megas >= 2 ? 7 : megas === 1 ? 1 : 0;
    if (clashes([...ms, c], f).length > clashCount) score -= 3;
    if (items.has(c.i)) score -= 0.8;
    if (p.u >= 8) reasons.push([1.2, `On ${p.u}% of ranked doubles teams`]);

    if (!best[s.p] || best[s.p].score < score) {
      best[s.p] = {
        score,
        member: c,
        reasons: reasons
          .sort((a, b) => b[0] - a[0])
          .slice(0, 3)
          .map((r) => r[1]),
        itemTaken: items.has(c.i),
      };
    }
  }
  return Object.values(best)
    .sort((a, b) => b.score - a.score)
    .slice(0, 9);
}
