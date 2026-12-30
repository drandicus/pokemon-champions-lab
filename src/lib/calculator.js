// The Calc tab: two Pokémon and a field, separate from your team and the battle.
import { I, M, P, gen } from './season.js';
import { TE, WE, abil, fix, formOf, fresh, hit, speed } from './pokemon.js';
import { fieldFor, newActive, newBoard, other, sideKey, startForm } from './battle.js';
import { id } from './util.js';

/** Full HP, no changes, and not Mega Evolved until you say so. */
const freshSpot = (m) => newActive(0, startForm(m));
const calcBoard = (a, b) => ({
  ...newBoard(),
  me: [freshSpot(a), newActive(-1)],
  foe: [freshSpot(b), newActive(-1)],
});

const noFoes = () => [null, null, null, null, null, null];

/**
 * me and foe: the two being compared, one each. f: format. one: spread moves have a single target.
 * hits: chosen number of hits by move. foes: their team, loaded ahead of time. at: which slot of
 * each team is being compared, -1 for neither. spots: HP, boosts and so on kept for each slot.
 * seen: damage you recorded, for working out Stat Points.
 */
export function newCalc(a, b, f = 'D') {
  const me = a || fresh('garchomp', f);
  const foe = b || fresh('incineroar', f);
  const calc = {
    me: [me],
    foe: [foe],
    B: calcBoard(me, foe),
    f,
    one: 0,
    hits: {},
    foes: noFoes(),
    at: { me: -1, foe: -1 },
    spots: { me: {}, foe: {} },
    seen: [],
  };
  settle(calc, {});
  return calc;
}

export function loadCalc(o) {
  const a = fix(o?.me?.[0]);
  const b = fix(o?.foe?.[0]);
  if (!a || !b) return null;
  const foes = noFoes().map((_, i) => fix(o.foes?.[i]));
  const at = { me: o.at?.me ?? -1, foe: foes[o.at?.foe]?.p === b.p ? o.at.foe : -1 };
  const B = { ...calcBoard(a, b), ...o.B };
  if (!B.me[0].form) Object.assign(B.me[0], startForm(a));
  if (!B.foe[0].form) Object.assign(B.foe[0], startForm(b));
  return {
    me: [a],
    foe: [b],
    B,
    f: o.f === 'S' ? 'S' : 'D',
    one: o.one ? 1 : 0,
    hits: o.hits || {},
    foes,
    at,
    spots: { me: {}, foe: {}, ...o.spots },
    seen: Array.isArray(o.seen) ? o.seen.filter((x) => fix(x.by) && P[x.p]) : [],
  };
}

const copy = (x) => JSON.parse(JSON.stringify(x));

/** Puts slot i of a team on side w. Whoever was there keeps its HP and boosts for when it returns. */
export function choose(calc, w, i, member) {
  const was = calc.at[w];
  if (was >= 0) calc.spots[w][was] = { p: calc[w][0].p, b: copy(calc.B[w][0]) };
  const saved = calc.spots[w][i];
  calc.at[w] = i;
  calc[w] = [copy(member)];
  calc.B[w][0] = saved?.p === member.p ? copy(saved.b) : freshSpot(member);
}

/** Replaces their team and compares against its first Pokémon. */
export function setFoes(calc, members) {
  calc.foes = noFoes().map((_, i) => (members[i] ? copy(members[i]) : null));
  calc.spots.foe = {};
  calc.seen = [];
  calc.at.foe = -1;
  const first = calc.foes.findIndex(Boolean);
  if (first >= 0) choose(calc, 'foe', first, calc.foes[first]);
}

export function addFoes(calc, ids) {
  for (const p of ids) {
    const free = calc.foes.indexOf(null);
    if (free < 0 || calc.foes.some((m) => m && P[m.p].n === P[p].n)) continue;
    calc.foes[free] = fresh(p, calc.f);
    if (calc.at.foe < 0) choose(calc, 'foe', free, calc.foes[free]);
  }
}

/** Full HP, no boosts, empty field. The Pokémon and their team stay. */
export function clearConditions(calc) {
  Object.assign(calc, {
    B: calcBoard(calc.me[0], calc.foe[0]),
    one: 0,
    hits: {},
    spots: { me: {}, foe: {} },
  });
  settle(calc, {});
}

/** Shows the calculator to the shared editors as if it were a team against an opponent. */
export const asLab = (d) => ({
  B: d.calc.B,
  foe: d.calc.foe,
  teams: [{ id: 'calc', m: d.calc.me }],
  cur: 'calc',
});

const SIDES = ['me', 'foe'];
/** Species and ability in play on each side, to notice changes. */
export const inPlay = (calc) =>
  Object.fromEntries(
    SIDES.map((w) => [
      w,
      { p: calc[w][0].p, at: calc.at[w], a: abil(formOf(calc[w][0], calc.B[w][0], true), calc[w][0]) },
    ]),
  );

/** After an edit: clears conditions of a replaced Pokémon and keeps weather and terrain in step with abilities. */
export function settle(calc, before) {
  const { B } = calc;
  for (const w of SIDES) {
    const m = calc[w][0];
    // choose() already set the conditions when the slot changed.
    if (before[w] && before[w].p !== m.p && before[w].at === calc.at[w]) B[w][0] = freshSpot(m);
    // Without its stone it cannot stay Mega.
    const { form } = B[w][0];
    if (P[form]?.stone && P[form].stone !== id(m.i)) B[w][0].form = m.p;
  }
  // Results about a Pokémon that is no longer in that slot are of no use.
  if (calc.seen.length && before.foe && before.foe.p !== calc.foe[0].p && before.foe.at === calc.at.foe)
    calc.seen = calc.seen.filter((x) => x.slot !== calc.at.foe || x.p === calc.foe[0].p);
  // Edits to the one being compared are kept on their team.
  if (calc.foes[calc.at.foe]) calc.foes[calc.at.foe] = copy(calc.foe[0]);
  const now = inPlay(calc);
  for (const w of SIDES) {
    const was = before[w]?.a;
    const is = now[w].a;
    if (was === is && before[w]?.p === now[w].p) continue;
    const rival = now[other(w)].a;
    if (WE[was] && B.w === WE[was] && WE[rival] !== B.w) B.w = WE[rival] || '';
    if (TE[was] && B.t === TE[was] && TE[rival] !== B.t) B.t = TE[rival] || '';
    if (WE[is]) B.w = WE[is];
    if (TE[is]) B.t = TE[is];
    const b = B[w][0].b;
    if (is === 'Special Order' && was !== is) b[2] = Math.min(6, b[2] + 1);
    else if (was === 'Special Order' && was !== is && before[w].p === now[w].p) b[2] = Math.max(-6, b[2] - 1);
  }
}

/** The Mega forms side w can take: the one its stone allows, or every one of its species if it holds none. */
export function megaChoices(m) {
  const all = Object.values(P).filter((p) => p.of === m.p && p.stone);
  const held = all.filter((p) => p.stone === id(m.i));
  return held.length ? held : all;
}
/** Turns a Mega form on or off. Turning it on hands over the stone if needed. */
export function toggleMega(calc, w, form) {
  const m = calc[w][0];
  const spot = calc.B[w][0];
  if (spot.form === form) {
    spot.form = m.p;
    return;
  }
  m.i = I[P[form].stone].name;
  spot.form = form;
}

/** How a member of either team looks right now, for its button. */
export function lookOf(calc, w, i, m) {
  if (calc.at[w] === i && calc[w][0].p === m.p) return formOf(calc[w][0], calc.B[w][0], true);
  const saved = calc.spots[w][i];
  return formOf(m, saved?.p === m.p ? saved.b : freshSpot(m), true);
}

export function swapSides(calc) {
  const { B } = calc;
  calc.at = { me: -1, foe: -1 };
  [calc.me, calc.foe] = [calc.foe, calc.me];
  [B.me, B.foe] = [B.foe, B.me];
  [B.sm, B.sf] = [B.sf, B.sm];
}

/** The range a multi-hit move allows, or null. Always-3-hit moves and the like have nothing to choose. */
export function hitRange(mv) {
  const n = gen.moves.get(mv)?.multihit;
  return Array.isArray(n) ? n : null;
}

/** What one of your moves does to each of their team, as it stands. Without a move, your strongest hit. */
export function intoEach(calc, mv) {
  const { B, f, one } = calc;
  const a = { m: calc.me[0], b: B.me[0] };
  const field = fieldFor(B, 'me', f);
  return calc.foes.map((m, i) => {
    if (!m) return null;
    const saved = calc.spots.foe[i];
    const b = i === calc.at.foe ? B.foe[0] : saved?.p === m.p ? saved.b : freshSpot(m);
    const moves = mv ? [mv] : a.m.mv.filter((v) => v && M[v].c !== '-');
    const all = moves.map((v) => ({
      mv: v,
      h: hit(a.m, a.b, m, b, v, field, B.crit, f === 'D' && !!one, calc.hits[v]),
    }));
    return { hp: b.hp, ...(strongest(all.filter((x) => x.h?.hi)) || { mv: null, h: null }) };
  });
}

/** Every damaging move of side w against the other side. */
export function results(calc, w) {
  const { B, f, one } = calc;
  const a = { m: calc[w][0], b: B[w][0] };
  const d = { m: calc[other(w)][0], b: B[other(w)][0] };
  const field = fieldFor(B, w, f);
  return a.m.mv
    .filter((v) => v && M[v].c !== '-')
    .map((mv) => {
      const h = hit(a.m, a.b, d.m, d.b, mv, field, B.crit, f === 'D' && !!one, calc.hits[mv]);
      return { mv, w, h: h && h.hi ? h : null };
    });
}

const quiet = (fn) => {
  try {
    return fn() || '';
  } catch {
    return '';
  }
};
/** Everything worth showing about one result. */
export function details(h) {
  const { r } = h;
  const d = r.damage;
  const [min, max] = r.range();
  return {
    min,
    max,
    maxHp: r.defender.maxHP(),
    nowHp: r.defender.curHP(),
    rolls: Array.isArray(d) && typeof d[0] === 'number' && d.length === 16 ? d : null,
    ko: quiet(() => r.kochance(false).text),
    recovery: quiet(() => r.recovery('%').text),
    recoil: quiet(() => r.recoil('%').text),
    text: quiet(() => r.fullDesc('%', false)) || quiet(() => r.moveDesc()),
  };
}

export const speeds = (calc) =>
  Object.fromEntries(
    SIDES.map((w) => [w, speed(calc[w][0], calc.B[w][0], calc.B[sideKey(w)], calc.B.w, calc.B.t)]),
  );
export const strongest = (list) =>
  list.reduce((best, x) => (x.h && (!best || x.h.hi > best.h.hi) ? x : best), null);
