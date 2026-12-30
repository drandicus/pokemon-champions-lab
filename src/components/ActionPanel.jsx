import { useState } from 'react';
import { M, P } from '../lib/season.js';
import { id, range } from '../lib/util.js';
import { formOf, hit, mtype, setsFor, stats } from '../lib/pokemon.js';
import { active, activeCount, fieldFor, lonelySpread, other, recordMove } from '../lib/battle.js';
import { TypeTag } from './TypeTag.jsx';

const SELF = [
  'self',
  'allySide',
  'allyTeam',
  'adjacentAlly',
  'adjacentAllyOrSelf',
  'allies',
  'all',
  'foeSide',
];
const keyOf = (t) => t.w + t.k;

/** Which Pokémon a move can hit: { all: hits everyone listed, list }. */
function targetsOf(B, x, mv, lists, f) {
  const up = (w) =>
    range(activeCount(f))
      .map((k) => active(B, lists[w], w, k))
      .filter((t) => t && t.b.hp > 0);
  const foes = up(other(x.w));
  const ally = up(x.w).filter((t) => t.k !== x.k);
  const move = M[mv];
  if (!mv || SELF.includes(move.tg)) return { all: true, list: [] };
  if (move.tg === 'allAdjacentFoes' || (mv === 'expandingforce' && B.t === 'Psychic'))
    return { all: true, list: foes };
  if (move.tg === 'allAdjacent') return { all: true, list: [...foes, ...ally] };
  return { all: foes.length + ally.length === 1, list: [...foes, ...ally] };
}

/** Damage and HP-left boxes for one target. Filling either one fills the other. */
function DamageEntry({ t, value, onChange, expected, autoFocus }) {
  const mine = t.w === 'me';
  const max = mine ? stats(formOf(t.m, t.b, true), t.m)[0] : 100;
  const now = mine ? Math.round((t.b.hp / 100) * max) : Math.round(t.b.hp);
  const unit = mine ? 'HP' : '%';
  const fromLoss = (v) => onChange(v === '' ? null : Math.max(0, now - Number(v)));
  const fromLeft = (v) => onChange(v === '' ? null : Math.max(0, Math.min(Number(v), max)));
  const loss = value == null ? '' : now - value;
  return (
    <div className="entry">
      <b>{formOf(t.m, t.b, true).name}</b>
      <label>
        Damage, {unit}
        <input
          type="number"
          inputMode="numeric"
          min="0"
          max={max}
          id={`dmg${keyOf(t)}`}
          value={loss}
          autoFocus={autoFocus}
          onChange={(e) => fromLoss(e.target.value)}
        />
      </label>
      <label>
        {unit} left
        <input
          type="number"
          inputMode="numeric"
          min="0"
          max={max}
          id={`left${keyOf(t)}`}
          value={value ?? ''}
          onChange={(e) => fromLeft(e.target.value)}
        />
      </label>
      <button type="button" onClick={() => onChange(0)}>
        Fainted
      </button>
      <span className="dim">
        {expected ? `Expected ${expected}` : `Had ${now}${mine ? ` of ${max} HP` : '%'}`}
      </span>
    </div>
  );
}

export default function ActionPanel({ B, x, lists, known, f, act, onDone }) {
  const { m, w, k } = x;
  const [mv, setMv] = useState(null); // null: not chosen yet, '': some other move
  const [find, setFind] = useState('');
  const [aim, setAim] = useState(null);
  const [left, setLeft] = useState({});
  const [crit, setCrit] = useState(false);

  // Their revealed moves come first, then what this Pokémon usually runs.
  const seen = w === 'foe' ? known?.mv || [] : [];
  const usual = w === 'foe' ? [...m.mv, ...setsFor(m.p, f).flatMap((s) => s.mv.map(id))] : m.mv;
  const full = seen.length >= 4;
  const q = id(find);
  const found = q
    ? P[m.p].m
        .filter((v) => v.includes(q))
        .sort((a, b) => b.startsWith(q) - a.startsWith(q))
        .slice(0, 8)
    : [];
  const moves = q
    ? found
    : [...new Set([...seen, ...(full ? [] : usual)])].filter((v) => M[v]).slice(0, w === 'foe' ? 8 : 4);

  const choose = (v) => {
    setMv(v);
    setLeft({});
    setAim(null);
    setCrit(false);
  };
  const { all, list } = targetsOf(B, x, mv, lists, f);
  const targets = all ? list : list.filter((t) => keyOf(t) === aim);
  const damaging = mv && M[mv].c !== '-';
  const field = fieldFor(B, w, f);

  const save = (failed) => {
    const hits = targets.map((t) => {
      const v = left[keyOf(t)];
      if (v == null || !damaging) return { w: t.w, k: t.k, left: null };
      if (t.w === 'foe') return { w: t.w, k: t.k, left: v };
      const max = stats(formOf(t.m, t.b, true), t.m)[0];
      return {
        w: t.w,
        k: t.k,
        left: (v / max) * 100,
        lost: v > 0 ? Math.round((t.b.hp / 100) * max) - v : null,
      };
    });
    act((bd, l) => recordMove(bd, l, { w, k, mv, crit, failed, hits }));
    onDone();
  };

  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        if (mv != null && (all || aim)) save(false);
      }}
    >
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h3>{formOf(m, x.b).name} used</h3>
        <button type="button" onClick={onDone}>
          Cancel
        </button>
      </div>
      <div className="chips">
        {moves.map((v) => (
          <button key={v} type="button" aria-pressed={mv === v} onClick={() => choose(v)}>
            <TypeTag type={mtype(v, m)} />
            {M[v].name}
            {seen.includes(v) && <small> seen</small>}
          </button>
        ))}
        {w === 'foe' && !q && (
          <button type="button" aria-pressed={mv === ''} onClick={() => choose('')}>
            Not sure
          </button>
        )}
      </div>
      {w === 'foe' && (
        <input
          type="search"
          id="findmove"
          placeholder="Another move"
          aria-label="Find another move"
          autoComplete="off"
          value={find}
          onChange={(e) => setFind(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (found[0]) {
                choose(found[0]);
                setFind('');
              }
            }
          }}
        />
      )}
      {mv != null && (
        <>
          {!all && (
            <div className="chips">
              <span>On</span>
              {list.map((t) => (
                <button
                  key={keyOf(t)}
                  type="button"
                  className={t.w}
                  aria-pressed={aim === keyOf(t)}
                  onClick={() => setAim(keyOf(t))}
                >
                  {t.w === w ? 'ally ' : ''}
                  {formOf(t.m, t.b, true).name}
                </button>
              ))}
            </div>
          )}
          {damaging &&
            targets.map((t, i) => {
              const h = hit(m, x.b, t.m, t.b, mv, field, crit, lonelySpread(B, x, mv, f));
              const max = t.w === 'me' ? stats(formOf(t.m, t.b, true), t.m)[0] / 100 : 1;
              return (
                <DamageEntry
                  key={keyOf(t)}
                  t={t}
                  autoFocus={i === 0}
                  value={left[keyOf(t)]}
                  onChange={(v) => setLeft({ ...left, [keyOf(t)]: v })}
                  expected={
                    h &&
                    (h.hi
                      ? `${Math.round(h.lo * max)} to ${Math.round(h.hi * max)}${t.w === 'me' ? ' HP' : '%'}`
                      : 'no effect')
                  }
                />
              );
            })}
          {(all || aim) && (
            <div className="row">
              <button type="submit" className="go">
                Save
              </button>
              {mv && (
                <button type="button" onClick={() => save(true)}>
                  Missed or blocked
                </button>
              )}
              {damaging && (
                <label className="tg">
                  <input
                    type="checkbox"
                    id="acrit"
                    checked={crit}
                    onChange={(e) => setCrit(e.target.checked)}
                  />
                  Critical hit
                </label>
              )}
            </div>
          )}
          {damaging && (all || aim) && (
            <p className="dim">Leave the numbers empty if you missed them. The order still counts.</p>
          )}
        </>
      )}
    </form>
  );
}
