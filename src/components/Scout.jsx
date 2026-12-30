import { useState } from 'react';
import { M, P } from '../lib/season.js';
import { SN, sum } from '../lib/util.js';
import { formOf, stats } from '../lib/pokemon.js';
import Badge from './Badge.jsx';

const lowest = (p, i) => (i ? Math.floor((p.s[i] + 20) * 0.9) : p.s[0] + 75);
const highest = (p, i) => (i ? Math.floor((p.s[i] + 52) * 1.1) : p.s[0] + 107);
const points = (sp) =>
  sp
    .map((v, i) => (v ? `${v} ${SN[i]}` : ''))
    .filter(Boolean)
    .join(', ');
const likely = (share) => (share > 0.5 ? 'Very likely' : share > 0.2 ? 'Likely' : 'Possible');

/** The likely range of one stat, drawn between the lowest and highest it could legally be. */
function StatRange({ p, i, r }) {
  const lo = lowest(p, i);
  const at = (v) => ((v - lo) / (highest(p, i) - lo)) * 100;
  return (
    <div className="sr num">
      <span>{SN[i]}</span>
      <div>
        <i style={{ left: `${at(r.lo)}%`, width: `${Math.max(2, at(r.hi) - at(r.lo))}%` }} />
        <u style={{ left: `${at(r.best)}%` }} />
      </div>
      <b>{r.lo === r.hi ? r.lo : `${r.lo}–${r.hi}`}</b>
    </div>
  );
}

/** What the results so far say about each opponent. */
export default function Scout({ B, foes, read, act, pick, useGuess, setUseGuess }) {
  const [open, setOpen] = useState(null);
  // Follows whichever opponent was just involved, until you tap another one.
  const latest = B.log.findLast(
    (e) => e.kind !== 'end' && (e.w === 'foe' || e.hits?.some((h) => h.w === 'foe')),
  );
  const involved = latest && (latest.w === 'foe' ? latest.s : latest.hits.find((h) => h.w === 'foe').s);
  const slot = [
    open?.at === B.log.length ? open.slot : null,
    involved,
    B.foe[0].s,
    foes.findIndex(Boolean),
  ].find((n) => n != null && foes[n]);
  const x = read.list[slot];
  if (!x) return null;
  const foe = foes[slot];
  const p = P[foe.p];
  const form = formOf(foe, B.foe.find((b) => b.s === slot) || B.bench.foe[slot] || { form: p.id });
  const { est, seen } = x;
  const shown = [0, est.main, 2, 4, 5];
  const known = (fn) =>
    act((bd, l) => {
      const s = (bd.seen[slot] ||= { mv: [], item: false });
      fn(s, l.foe[slot]);
    });
  return (
    <aside className="scout">
      <h2>What they're running</h2>
      <div className="chips">
        {foes.map(
          (m, i) =>
            m && (
              <button
                key={i}
                type="button"
                className="foe"
                aria-pressed={i === slot}
                onClick={() => setOpen({ slot: i, at: B.log.length })}
              >
                <Badge form={P[m.p]} size={24} />
                {P[m.p].name}
                {read.list[i].est.evidence > 0 && <small> {read.list[i].est.evidence}</small>}
              </button>
            ),
        )}
      </div>
      <p className="dim">
        {est.evidence
          ? `Based on ${est.evidence} result${est.evidence > 1 ? 's' : ''} in this battle.`
          : 'No results yet, so this is what the usual sets look like.'}
      </p>
      {est.misfit.length > 0 && (
        <p className="warn">
          No legal set explains this: {est.misfit.join('; ')}. Check that entry for a critical hit, Helping
          Hand or a typo.
        </p>
      )}
      <div className="ranges">
        {shown.map((i) => (
          <StatRange key={i} p={form} i={i} r={shift(est.ranges[i], p, form, foe, i, est)} />
        ))}
      </div>
      <p className="dim">Band: likely values at level 50. Line: best guess.</p>
      <h3>Best fits</h3>
      <ol className="fits">
        {est.top.map((t) => (
          <li key={t.nat + t.sp.join()}>
            <b>{t.name || bulkName(t.sp)}</b> <span className="dim">{likely(t.share)}</span>
            <br />
            {t.nat}, {points(t.sp)}
            {sum(t.sp) ? '' : 'no Stat Points'}
          </li>
        ))}
      </ol>
      <h3>Item</h3>
      <div className="row">
        <button
          type="button"
          onClick={() => {
            known((s) => {
              s.item = true;
            });
            pick({ type: 'item', w: 'foe', n: slot });
          }}
        >
          {seen.item ? foe.i || 'No item' : 'I saw the item'}
        </button>
        {seen.item ? (
          <button
            type="button"
            onClick={() =>
              known((s) => {
                s.item = false;
              })
            }
          >
            Not sure
          </button>
        ) : (
          <span className="dim">
            Guess: {est.items.map(([i, w]) => `${i || 'none'} ${Math.round(w * 100)}%`).join(', ')}
          </span>
        )}
      </div>
      <h3>Moves seen</h3>
      <p>
        {seen.mv.length ? seen.mv.map((v) => M[v].name).join(', ') : <span className="dim">None yet</span>}
      </p>
      <label className="tg">
        <input
          type="checkbox"
          id="guess"
          checked={useGuess}
          onChange={(e) => setUseGuess(e.target.checked)}
        />
        Use these estimates in the damage numbers
      </label>
    </aside>
  );
}

/** Ranges are worked out for the normal form; this moves them to the Mega form's stats. */
function shift(r, p, form, foe, i, est) {
  if (p === form) return r;
  const change = stats(form, est.best)[i] - stats(p, est.best)[i];
  return { lo: r.lo + change, hi: r.hi + change, best: r.best + change };
}
const bulkName = (sp) => {
  const n = sp[0] + sp[2] + sp[4];
  const lean = sp[2] - sp[4] >= 8 ? ', mostly Defense' : sp[4] - sp[2] >= 8 ? ', mostly Sp. Def' : '';
  return (
    (n >= 50 ? 'Very bulky' : n >= 30 ? 'Bulky' : n >= 12 ? 'Some bulk' : 'Little bulk') +
    (n >= 12 ? lean : '')
  );
};
