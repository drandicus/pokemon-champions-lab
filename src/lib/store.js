// App state: teams, the opponent, the battlefield and the calculator. Saved in this browser's local storage.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { produce } from 'immer';
import { range, uid } from './util.js';
import { fix, fresh, fromSet, setsFor } from './pokemon.js';
import { fixBoard, newBoard, switchIn } from './battle.js';
import { inPlay, loadCalc, newCalc, settle } from './calculator.js';

const KEY = 'champions-team-lab-1';
export const emptySlots = () => [null, null, null, null, null, null];
export const newTeam = (name, f = 'D') => ({ id: uid(), name, f, m: emptySlots() });

function sampleState() {
  const team = newTeam('Sample: Rillaboom and Heatran');
  team.sample = 1;
  const used = new Set();
  team.m = ['rillaboom', 'heatran', 'sneasler', 'primarina', 'whimsicott', 'regidrago'].map((p) => {
    let m = fresh(p, 'D');
    if (used.has(m.i))
      m = setsFor(p, 'D')
        .map(fromSet)
        .find((x) => !used.has(x.i)) || {
        ...m,
        i: ['Focus Sash', 'Sitrus Berry', 'Leftovers', 'Lum Berry'].find((x) => !used.has(x)),
      };
    used.add(m.i);
    return m;
  });
  const s = {
    teams: [team],
    cur: team.id,
    slot: 0,
    fslot: -1,
    foe: ['incineroar', 'garchomp', 'basculegion', 'raichu', 'kingambit', 'farigiraf'].map((p) =>
      fresh(p, 'D'),
    ),
    foeSample: 1,
    B: newBoard(),
    calc: newCalc(team.m[0], fresh('incineroar', 'D')),
  };
  for (const k of [0, 1]) {
    switchIn(s.B, team.m, 'me', k);
    switchIn(s.B, s.foe, 'foe', k);
  }
  return s;
}

function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY));
    const teams = (o?.teams || [])
      .filter((t) => t && Array.isArray(t.m))
      .map((t) => ({
        id: t.id,
        name: t.name,
        f: t.f,
        ...(t.sample && { sample: 1 }),
        m: range(6).map((i) => fix(t.m[i])),
      }));
    if (!teams.length) return sampleState();
    const s = {
      teams,
      cur: teams.some((t) => t.id === o.cur) ? o.cur : teams[0].id,
      slot: o.slot ?? 0,
      fslot: o.fslot ?? -1,
      foe: range(6).map((i) => fix(o.foe?.[i])),
      foeSample: o.foeSample ? 1 : 0,
      B: { ...newBoard(), ...o.B },
      calc: loadCalc(o.calc),
    };
    const now = teams.find((t) => t.id === s.cur);
    s.calc ||= newCalc(now.m.find(Boolean), s.foe.find(Boolean), now.f);
    fixBoard(s.B, now.m, s.foe);
    return s;
  } catch {
    return sampleState();
  }
}

export const currentTeam = (s) => s.teams.find((t) => t.id === s.cur) || s.teams[0];

/**
 * edit(fn)              changes state; `fn` gets a draft it may change directly (Immer).
 * edit(fn, { undo })    also records an undo step. Edits in a row with the same text share one step.
 */
export function useLab() {
  const [{ now, past }, set] = useState(() => ({ now: load(), past: [], tag: '' }));

  const edit = useCallback((fn, { undo } = {}) => {
    set((h) => {
      const calcBefore = inPlay(h.now.calc);
      const next = produce(h.now, (d) => {
        fn(d, currentTeam(d));
        settle(d.calc, calcBefore);
        fixBoard(d.B, currentTeam(d).m, d.foe);
      });
      if (next === h.now) return h;
      if (!undo) return { now: next, past: h.past, tag: '' };
      if (typeof undo === 'string' && undo === h.tag) return { ...h, now: next };
      const { teams, cur, slot, foe, fslot, foeSample, B, calc } = h.now;
      return {
        now: next,
        past: [...h.past.slice(-59), { teams, cur, slot, foe, fslot, foeSample, B, calc }],
        tag: undo,
      };
    });
  }, []);

  const undo = useCallback(() => {
    set((h) => {
      if (!h.past.length) return h;
      const now = produce({ ...h.now, ...h.past.at(-1) }, (d) => fixBoard(d.B, currentTeam(d).m, d.foe));
      return { now, past: h.past.slice(0, -1), tag: '' };
    });
  }, []);

  const [saved, setSaved] = useState(true);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(now));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [now]);

  return useMemo(
    () => ({ state: now, team: currentTeam(now), edit, undo, canUndo: past.length > 0, saved }),
    [now, past, edit, undo, saved],
  );
}

/** The list a slot belongs to: your team ('me') or the opponent's ('foe'). */
export const listOf = (d, w) => (w === 'foe' ? d.foe : currentTeam(d).m);
/** Call after changing a list, so sample labels go away. */
export const markEdited = (d, w) => {
  if (w === 'foe') d.foeSample = 0;
  else delete currentTeam(d).sample;
};

// During development, a change to this file can change what the saved state holds, so start fresh from it.
if (import.meta.hot) import.meta.hot.accept(() => location.reload());
