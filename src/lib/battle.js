// Battle helpers: who to bring, the state of the field, turn order and damage.
import { P, M, META } from './season.js';
import { range, sum } from './util.js';
import { TE, WE, abil, duel, formOf, forms, fresh, hit, megaOf, speed } from './pokemon.js';
import { combos, has, isA } from './synergy.js';

export const activeCount = (f) => (f === 'D' ? 2 : 1);
export const topFoes = (n, f) =>
  Object.values(P)
    .filter((p) => p.u)
    .sort((a, b) => b.u - a.u)
    .slice(0, n)
    .map((p) => fresh(p.id, f));

// ---------- who to bring ----------
/** mine and foes are lists without gaps. Returns the matchup grid, the best group and the lead (indexes into mine). */
export function plan(mine, foes, f) {
  const size = f === 'D' ? 4 : 3;
  const grid = mine.map((m) => foes.map((t) => duel(m, t, f)));
  if (mine.length <= size) return { grid, group: null };
  const comboWeight = (a, b) => sum(combos(mine[a], mine[b], f).map((x) => x.w));

  let group = null;
  const pick = (from, chosen) => {
    if (chosen.length === size) {
      let score = 0;
      foes.forEach((_, j) => {
        const v = chosen.map((i) => grid[i][j].s).sort((a, b) => b - a);
        score += v[0] + (v[1] || 0) * 0.6 + (v[2] || 0) * 0.2;
      });
      for (let a = 0; a < size; a++)
        for (let b = a + 1; b < size; b++) score += Math.min(1.2, comboWeight(chosen[a], chosen[b]) * 0.15);
      const megas = chosen.filter((i) => megaOf(mine[i])).length;
      if (megas > 1) score -= (megas - 1) * 1.5;
      if (!group || score > group.score) group = { score, chosen };
      return;
    }
    for (let i = from; i < mine.length; i++) pick(i + 1, [...chosen, i]);
  };
  pick(0, []);

  const pairs =
    f === 'D'
      ? group.chosen.flatMap((a, x) => group.chosen.slice(x + 1).map((b) => [a, b]))
      : group.chosen.map((a) => [a]);
  let lead = null;
  for (const l of pairs) {
    let score = sum(l.map((i) => (sum(grid[i].map((d) => d.s)) / foes.length) * 2));
    if (f === 'D') {
      score += Math.min(2, comboWeight(l[0], l[1]) * 0.3);
      for (const i of l) {
        if (has(mine[i], 'fakeout')) score += 0.7;
        if (has(mine[i], 'tailwind', 'trickroom')) score += 0.6;
        if (isA(mine[i], 'Intimidate')) score += 0.4;
      }
    }
    if (!lead || score > lead.score) lead = { score, l };
  }
  return {
    grid,
    lead: lead.l,
    group: [...lead.l, ...group.chosen.filter((i) => !lead.l.includes(i))],
    beats: (i) => foes.filter((_, j) => grid[i][j].s > 0.3),
    unanswered: foes.filter((_, j) => !group.chosen.some((i) => grid[i][j].s > 0.3)),
  };
}

// ---------- the field ----------
/** How many turns each effect lasts. Side effects without a number stay until you turn them off. */
export const LASTS = { tw: 4, tr: 5, grav: 5, ref: 5, ls: 5, av: 5, weather: 5, terrain: 5 };
const LONGER = {
  ref: 'Light Clay',
  ls: 'Light Clay',
  av: 'Light Clay',
  Sun: 'Heat Rock',
  Rain: 'Damp Rock',
  Sand: 'Smooth Rock',
  Snow: 'Icy Rock',
  terrain: 'Terrain Extender',
};
const newSide = () => ({ tw: 0, ref: 0, ls: 0, av: 0, hh: 0, fg: 0, sr: 0 });
/** One active Pokémon: s slot, hp percent, b boosts, st status, ko fainted allies. */
export const newActive = (s, saved) => ({
  s,
  hp: 100,
  b: [0, 0, 0, 0, 0],
  st: '',
  form: '',
  on: 0,
  ko: 0,
  ...saved,
});
/**
 * w weather and wt its turns left, t terrain and tt, tr Trick Room, sm your side, sf their side.
 * step 'preview' or 'fight'; bench keeps HP, status and Mega form of Pokémon that left the field;
 * seen holds what the opponent has revealed, by slot; log is everything recorded this battle.
 */
export const newBoard = () => ({
  me: [newActive(0), newActive(1)],
  foe: [newActive(0), newActive(1)],
  w: '',
  wt: 0,
  t: '',
  tt: 0,
  tr: 0,
  grav: 0,
  crit: 0,
  sm: newSide(),
  sf: newSide(),
  step: 'preview',
  turn: 1,
  log: [],
  bench: { me: {}, foe: {} },
  seen: {},
});

export const active = (board, members, w, k) => {
  const b = board[w][k];
  const m = b && members[b.s];
  return m ? { m, b, w, k } : null;
};
export const other = (w) => (w === 'me' ? 'foe' : 'me');
export const sideKey = (w) => (w === 'me' ? 'sm' : 'sf');

/** Points every active spot at a Pokémon that exists. Changes `board` in place. */
export function fixBoard(board, mine, foes) {
  for (const w of ['me', 'foe']) {
    const l = w === 'me' ? mine : foes;
    const ready = range(6).filter((i) => l[i] && !(board.bench[w][i]?.hp <= 0));
    const used = new Set();
    for (const k of [0, 1]) {
      const b = board[w][k];
      if (!l[b.s] || used.has(b.s)) {
        const next =
          ready.find((i) => !used.has(i) && i !== board[w][1 - k].s) ?? ready.find((i) => !used.has(i)) ?? -1;
        if (b.s !== next) board[w][k] = newActive(next);
      }
      const x = board[w][k];
      if (x.s < 0) continue;
      used.add(x.s);
      if (x.form && x.form !== l[x.s].p && !forms(l[x.s]).some((p) => p.id === x.form)) x.form = '';
    }
  }
}

const setWeather = (board, v, item) => {
  board.w = v;
  board.wt = item === LONGER[v] ? 8 : LASTS.weather;
};
const setTerrain = (board, v, item) => {
  board.t = v;
  board.tt = item === LONGER.terrain ? 8 : LASTS.terrain;
};

/** Applies what happens on switching in: weather, terrain and Special Order. */
export function switchIn(board, members, w, k) {
  const x = active(board, members, w, k);
  if (!x) return;
  const a = abil(formOf(x.m, x.b), x.m);
  if (WE[a]) setWeather(board, WE[a], x.m.i);
  if (TE[a]) setTerrain(board, TE[a], x.m.i);
  if (a === 'Special Order' && !x.b.b[2]) x.b.b[2] = 1;
}

const NO_DROPS = ['Clear Body', 'White Smoke', 'Full Metal Body', 'Mirror Armor'];
const NO_INTIMIDATE = [...NO_DROPS, 'Hyper Cutter', 'Inner Focus', 'Own Tempo', 'Oblivious', 'Scrappy'];
/** Changes stat stages on an active Pokémon, with the abilities that react to it. */
function boost(x, changes, byFoe) {
  const a = abil(formOf(x.m, x.b), x.m);
  const add = (i, v) => {
    x.b.b[i] = Math.max(-6, Math.min(6, x.b.b[i] + v));
  };
  const scale = a === 'Contrary' ? -1 : a === 'Simple' ? 2 : 1;
  changes.forEach((v, i) => {
    if (!v || (byFoe && v < 0 && NO_DROPS.includes(a))) return;
    add(i, v * scale);
    if (byFoe && v < 0 && a === 'Defiant') add(0, 2);
    if (byFoe && v < 0 && a === 'Competitive') add(2, 2);
  });
}
/** Lowers Attack on side w, as Intimidate does. */
export function intimidate(board, targets, w, f) {
  for (const k of range(activeCount(f))) {
    const x = active(board, targets, w, k);
    if (!x || x.b.hp <= 0) continue;
    const a = abil(formOf(x.m, x.b), x.m);
    if (NO_INTIMIDATE.includes(a)) continue;
    boost(x, [a === 'Guard Dog' ? 1 : -1, 0, 0, 0, 0], a !== 'Guard Dog');
    if (a === 'Rattled') boost(x, [0, 0, 0, 0, 1]);
    if (x.m.i === 'Adrenaline Orb') boost(x, [0, 0, 0, 0, 1]);
  }
}

// ---------- numbers ----------
const sideOf = (board, w) => board[sideKey(w)];
export function turnOrder(board, actives) {
  return actives
    .map((x) => ({ ...x, speed: speed(x.m, x.b, sideOf(board, x.w), board.w, board.t) }))
    .sort((a, b) => (board.tr ? a.speed - b.speed : b.speed - a.speed));
}

/** The field as the damage calculator wants it, for an attacker on side w. */
export function fieldFor(board, w, f) {
  const a = sideOf(board, w);
  const d = sideOf(board, other(w));
  return {
    gameType: f === 'D' ? 'Doubles' : 'Singles',
    weather: board.w || undefined,
    terrain: board.t || undefined,
    isGravity: !!board.grav,
    attackerSide: { isHelpingHand: !!a.hh, isTailwind: !!a.tw },
    defenderSide: {
      isReflect: !!d.ref,
      isLightScreen: !!d.ls,
      isAuroraVeil: !!d.av,
      isFriendGuard: !!d.fg,
      isSR: !!d.sr,
      isTailwind: !!d.tw,
    },
  };
}
const spreads = (mv) => /^allAdjacent/.test(M[mv].tg);
/** True when a spread move has just one Pokémon left to hit, so it is not weakened. */
export function lonelySpread(board, attacker, mv, f) {
  if (f !== 'D' || !spreads(mv)) return false;
  const up = (w, k) => board[w][k].s >= 0 && board[w][k].hp > 0;
  const ally = M[mv].tg === 'allAdjacent' && up(attacker.w, 1 - attacker.k);
  return [0, 1].filter((k) => up(other(attacker.w), k)).length + (ally ? 1 : 0) === 1;
}

/** Every damaging move of one attacker against each target. */
export function attackRows(board, attacker, targets, f) {
  const field = fieldFor(board, attacker.w, f);
  return attacker.m.mv
    .filter((v) => v && M[v].c !== '-')
    .map((v) => ({
      move: v,
      cells: targets.map((t) => {
        const h = hit(
          attacker.m,
          attacker.b,
          t.m,
          t.b,
          v,
          field,
          board.crit,
          lonelySpread(board, attacker, v, f),
        );
        if (!h || !h.hi) return null;
        let ko = '';
        try {
          ko = h.r.kochance(false).text || '';
        } catch {
          /* no knockout text for this hit */
        }
        return {
          lo: h.lo,
          hi: h.hi,
          ko,
          hpLeft: t.b.hp,
          explain: () => {
            try {
              return h.r.fullDesc('%', false);
            } catch {
              return h.r.moveDesc();
            }
          },
        };
      }),
    }));
}

// ---------- recording a battle ----------
const copy = (x) => JSON.parse(JSON.stringify(x));
/** The conditions at this moment, kept with each action so it can be worked out later. */
const moment = (B) =>
  copy({ me: B.me, foe: B.foe, w: B.w, t: B.t, tr: B.tr, grav: B.grav, sm: B.sm, sf: B.sf });
const newId = (B) => (B.log.at(-1)?.id || 0) + 1;

function arrive(B, lists, w, k, f) {
  switchIn(B, lists[w], w, k);
  const x = active(B, lists[w], w, k);
  if (x && abil(formOf(x.m, x.b), x.m) === 'Intimidate') {
    intimidate(B, lists[other(w)], other(w), f);
    return true;
  }
  return false;
}
/** Anything with a Mega form starts in its normal one, whatever it may be holding. */
export const startForm = (m) => (Object.values(P).some((p) => p.of === m.p && p.stone) ? { form: m.p } : {});

/** Starts turn 1. lists = { me, foe }; leads are the slots that start, by default the ones picked in the preview. */
export function beginBattle(B, lists, f, leads = { me: B.me.map((b) => b.s), foe: B.foe.map((b) => b.s) }) {
  Object.assign(B, newBoard(), { step: 'fight', leads: copy(leads) });
  const order = [];
  for (const w of ['me', 'foe']) {
    for (const k of [0, 1]) {
      const m = lists[w][leads[w][k]];
      B[w][k] = newActive(m ? leads[w][k] : -1, m && startForm(m));
      if (m && k < activeCount(f)) order.push({ w, k, v: speed(m, B[w][k]) });
    }
  }
  // Faster Pokémon's abilities go first, so the slower one's weather is the one that stays.
  order.sort((a, b) => b.v - a.v).forEach(({ w, k }) => arrive(B, lists, w, k, f));
}

export function switchTo(B, lists, w, k, slot, f) {
  const out = B[w][k];
  if (out.s >= 0) B.bench[w][out.s] = { hp: out.hp, st: out.st, form: out.form, ko: out.ko };
  const m = lists[w][slot];
  B[w][k] = newActive(slot, { ...startForm(m), ...B.bench[w][slot] });
  const scared = arrive(B, lists, w, k, f);
  B.log.push({
    id: newId(B),
    turn: B.turn,
    kind: 'switch',
    w,
    s: slot,
    p: m.p,
    out: out.s >= 0 ? lists[w][out.s]?.p : '',
    note: scared ? 'Intimidate lowered Attack' : '',
  });
}

/** Mega Evolves an active Pokémon. An opponent's stone becomes its known item. */
export function megaEvolve(B, lists, w, k, form, stone, f) {
  const { s } = B[w][k];
  const m = lists[w][s];
  const entry = {
    id: newId(B),
    turn: B.turn,
    kind: 'mega',
    w,
    s,
    p: P[form].of,
    form,
    stone,
    before: { ...moment(B), wt: B.wt, tt: B.tt },
    item: m.i,
    known: !!B.seen[s]?.item,
  };
  if (w === 'foe') {
    m.i = stone;
    (B.seen[s] ||= { mv: [], item: false }).item = true;
  }
  B[w][k].form = form;
  arrive(B, lists, w, k, f);
  B.log.push(entry);
}

/** Takes back a Mega Evolution, and what its ability did to the field. */
export function undoMega(B, lists, w, k) {
  const spot = B[w][k];
  const m = lists[w][spot.s];
  const megaAbility = P[spot.form]?.a[0];
  spot.form = m.p;
  const at = B.log.findLastIndex((e) => e.kind === 'mega' && e.w === w && e.s === spot.s);
  if (at < 0) return;
  const e = B.log[at];
  const later = B.log.slice(at + 1);
  if (w === 'foe' && m.i === e.stone) {
    m.i = e.item;
    if (B.seen[spot.s]) B.seen[spot.s].item = e.known;
  }
  if (e.before) {
    // Weather and terrain go back only if they are still the ones the Mega set.
    if (WE[megaAbility] && B.w === WE[megaAbility]) [B.w, B.wt] = [e.before.w, e.before.wt];
    if (TE[megaAbility] && B.t === TE[megaAbility]) [B.t, B.tt] = [e.before.t, e.before.tt];
    // Stat changes, such as from Intimidate, go back if nothing has happened since.
    if (!later.length) {
      for (const side of ['me', 'foe']) {
        for (const i of [0, 1])
          if (B[side][i].s === e.before[side][i].s) B[side][i].b = [...e.before[side][i].b];
      }
    }
  }
  // Anything recorded since then happened in the normal form, so the estimates should know.
  for (const x of later) for (const b of x.before?.[w] || []) if (b.s === spot.s) b.form = m.p;
  B.log.splice(at, 1);
}

/**
 * Records a move and updates the field.
 * action: { w, k, mv, crit, failed, hits: [{ w, k, left, lost }] }, where left is percent HP afterwards
 * (null if not entered) and lost is the exact HP lost when known.
 */
export function recordMove(B, lists, action) {
  const { w, k, mv, crit, failed, hits } = action;
  const user = active(B, lists[w], w, k);
  const move = M[mv];
  const entry = {
    id: newId(B),
    turn: B.turn,
    kind: 'move',
    w,
    k,
    s: user.b.s,
    p: user.m.p,
    mv,
    crit: !!crit,
    failed: !!failed,
    hits: [],
    before: moment(B),
  };
  if (w === 'foe' && mv) {
    const seen = (B.seen[user.b.s] ||= { mv: [], item: false });
    if (!seen.mv.includes(mv) && seen.mv.length < 4) seen.mv.push(mv);
  }
  if (move && !failed) {
    for (const h of hits) {
      const x = active(B, lists[h.w], h.w, h.k);
      if (!x) continue;
      const row = { w: h.w, k: h.k, s: x.b.s, p: x.m.p, from: x.b.hp, left: h.left, lost: h.lost ?? null };
      entry.hits.push(row);
      if (h.left != null) x.b.hp = h.left;
      if (x.b.hp <= 0) continue;
      if (move.bt) boost(x, move.bt, h.w !== w);
      if (move.st && !x.b.st) x.b.st = move.st;
    }
    if (move.bs) boost(user, move.bs);
    const side = sideOf(B, w);
    const item = user.m.i;
    if (['tw', 'ref', 'ls', 'av'].includes(move.fx))
      side[move.fx] = item === LONGER[move.fx] ? 8 : LASTS[move.fx];
    else if (move.fx === 'hh') side.hh = 1;
    else if (move.fx === 'sr') sideOf(B, other(w)).sr = 1;
    else if (move.fx === 'tr' || move.fx === 'grav') B[move.fx] = B[move.fx] ? 0 : LASTS[move.fx];
    else if (['Sun', 'Rain', 'Sand', 'Snow'].includes(move.fx)) setWeather(B, move.fx, item);
    else if (move.fx) setTerrain(B, move.fx, item);
  }
  B.log.push(entry);
}

export function endTurn(B) {
  const over = [];
  const tick = (o, key, name) => {
    if (o[key] > 0) {
      o[key] -= 1;
      if (!o[key]) over.push(name);
    }
  };
  for (const [side, whose] of [
    [B.sm, 'Your'],
    [B.sf, 'Their'],
  ]) {
    tick(side, 'tw', `${whose} Tailwind`);
    tick(side, 'ref', `${whose} Reflect`);
    tick(side, 'ls', `${whose} Light Screen`);
    tick(side, 'av', `${whose} Aurora Veil`);
    side.hh = 0;
  }
  tick(B, 'tr', 'Trick Room');
  tick(B, 'grav', 'Gravity');
  if (B.w && B.wt > 0 && --B.wt === 0) {
    over.push(B.w);
    B.w = '';
  }
  if (B.t && B.tt > 0 && --B.tt === 0) {
    over.push(`${B.t} Terrain`);
    B.t = '';
  }
  B.log.push({ id: newId(B), turn: B.turn, kind: 'end', over });
  B.turn += 1;
}

/** Everything in effect, as short labels with turns left. */
export function effects(B) {
  const out = [];
  const add = (on, name, w) =>
    on && out.push({ name, left: on > 1 || name !== 'Helping Hand' ? Number(on) : 0, w });
  add(B.w && (B.wt || 1), B.w);
  add(B.t && (B.tt || 1), `${B.t} Terrain`);
  add(B.tr, 'Trick Room');
  add(B.grav, 'Gravity');
  for (const [w, s] of [
    ['me', B.sm],
    ['foe', B.sf],
  ]) {
    add(s.tw, 'Tailwind', w);
    add(s.ref, 'Reflect', w);
    add(s.ls, 'Light Screen', w);
    add(s.av, 'Aurora Veil', w);
    if (s.hh) out.push({ name: 'Helping Hand', left: 0, w });
    if (s.sr) out.push({ name: 'Stealth Rock', left: 0, w });
  }
  return out;
}

export const seasonOver = () => Date.now() > new Date(META.end);
