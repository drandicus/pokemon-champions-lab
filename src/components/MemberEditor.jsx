import { useState } from 'react';
import { A, I, M, NAT, P } from '../lib/season.js';
import { SN, STAT_NAMES, id, sum } from '../lib/util.js';
import { formOf, fromSet, mtype, setsFor, stats } from '../lib/pokemon.js';
import { dm } from '../lib/synergy.js';
import { listOf, markEdited } from '../lib/store.js';
import Badge from './Badge.jsx';
import { TypeTag, TypeTags } from './TypeTag.jsx';

const natureList = () =>
  Object.values(NAT).sort((a, b) => (a.up < 0) - (b.up < 0) || a.up - b.up || a.dn - b.dn);
const natureLabel = (n) =>
  n.up > 0 && n.up !== n.dn ? `${n.name} (+${SN[n.up]} −${SN[n.dn]})` : `${n.name} (neutral)`;

const SPREADS = [
  ['Fast attacker', [2, 0, 0, 0, 0, 32], true],
  ['Bulky attacker', [32, 0, 2, 0, 0, 0], true],
  ['Bulky support', [32, 0, 17, 0, 17, 0], false],
  ['Clear', [0, 0, 0, 0, 0, 0], false],
];
/** 1 for Attack, 3 for Sp. Atk: whichever this Pokémon's moves use more. */
function mainAttack(m) {
  const moves = dm(m);
  const physical = moves.filter((v) => M[v].c === 'P').length;
  if (moves.length && physical * 2 !== moves.length) return physical * 2 > moves.length ? 1 : 3;
  const s = formOf(m).s;
  return s[1] >= s[3] ? 1 : 3;
}

const Bar = ({ value, old }) => (
  <div className={old ? 'bar old' : 'bar'}>
    <i style={{ width: `${Math.min(100, value / 2.4)}%` }} />
  </div>
);
const Difference = ({ value }) =>
  value ? (
    <span style={{ color: value > 0 ? 'var(--meink)' : 'var(--foeink)' }}>
      {value > 0 ? '+' : '−'}
      {Math.abs(value)}
    </span>
  ) : (
    <span className="dim">same</span>
  );

function StatRow({ w, i, member, base, final, mega, onPoints }) {
  const [typed, setTyped] = useState(null); // text being typed, so the box can be empty for a moment
  const n = NAT[member.nat];
  const sign = i && n.up !== n.dn ? (n.up === i ? '+' : n.dn === i ? '−' : '') : '';
  return (
    <>
      <label htmlFor={`${w}r${i}`}>
        {SN[i]}
        {sign && <span style={{ color: sign === '+' ? 'var(--meink)' : 'var(--foeink)' }}> {sign}</span>}
      </label>
      <input
        type="range"
        id={`${w}r${i}`}
        min="0"
        max="32"
        value={member.sp[i]}
        aria-label={`${STAT_NAMES[i]} Stat Points`}
        onChange={(e) => onPoints(i, e.target.value)}
      />
      <input
        type="number"
        id={`${w}n${i}`}
        inputMode="numeric"
        min="0"
        max="32"
        value={typed ?? member.sp[i]}
        aria-label={`${STAT_NAMES[i]} Stat Points, exact`}
        onChange={(e) => {
          setTyped(e.target.value === '' ? '' : null);
          onPoints(i, e.target.value);
        }}
        onBlur={() => setTyped(null)}
      />
      <div>
        {mega ? (
          <>
            <div className="two">
              <b>{base}</b>
              <b className="aft">{final}</b>
              <span className="df">
                <Difference value={final - base} />
              </span>
            </div>
            <Bar value={base} old />
          </>
        ) : (
          <b>{final}</b>
        )}
        <Bar value={final} />
      </div>
    </>
  );
}

/** Edits one Pokémon. w is 'me' or 'foe'; n is the slot. fixed: the slot can be changed but not emptied. */
export default function MemberEditor({ w, n, member: m, format, edit, pick, fixed }) {
  if (!m) {
    if (w === 'foe')
      return (
        <p className="dim">
          Pick any opponent above to check or change the set you expect. New entries start with a common set.
        </p>
      );
    return (
      <>
        <div className="row">
          <h2>Slot {n + 1} is open</h2>
          <button type="button" className="go" onClick={() => pick({ type: 'pokemon', w, n })}>
            Choose a Pokémon
          </button>
        </div>
        <p className="dim" style={{ marginTop: 8 }}>
          Or add one of the suggested teammates below.
        </p>
      </>
    );
  }
  const p = P[m.p];
  const form = formOf(m, null, true);
  const mega = !!form.stone;
  const base = stats(p, m);
  const final = stats(form, m);
  const sets = setsFor(m.p, format);

  const change = (fn, undo = true) =>
    edit(
      (d) => {
        const l = listOf(d, w);
        fn(l[n], l);
        markEdited(d, w);
      },
      { undo },
    );
  const setPoints = (i, value) =>
    change((x) => {
      x.sp[i] = Math.max(0, Math.min(32, 66 - sum(x.sp) + x.sp[i], Math.round(Number(value)) || 0));
    }, `points-${w}-${n}-${m.p}`);
  const applySpread = ([, points, attacks]) =>
    change((x) => {
      x.sp = [...points];
      if (attacks) x.sp[mainAttack(m)] = 32;
    });

  return (
    <div className="ed">
      <div className="head">
        <Badge form={form} size={64} />
        {mega ? (
          <div>
            <h2>{p.name}</h2>
            <span className="row" style={{ marginTop: 6 }}>
              <TypeTags types={p.t} />
              <span aria-hidden="true">→</span>
              <b>{form.name.replace(`${p.name}-`, '').replace('-', ' ')}</b>
              <TypeTags types={form.t} />
            </span>
          </div>
        ) : (
          <>
            <h2>{form.name}</h2>
            <span className="row">
              <TypeTags types={form.t} />
            </span>
          </>
        )}
        {p.u && <span className="dim">On {p.u}% of ranked doubles teams</span>}
        <div className="row">
          <button type="button" onClick={() => pick({ type: 'pokemon', w, n })}>
            Change
          </button>
          {!fixed && (
            <button
              type="button"
              onClick={() =>
                change((_, l) => {
                  l[n] = null;
                })
              }
            >
              Remove
            </button>
          )}
        </div>
      </div>

      <div>
        {sets.length > 0 && (
          <div className="f">
            <label htmlFor={`${w}set`}>Start from a common set</label>
            <select
              id={`${w}set`}
              value=""
              onChange={(e) =>
                change((_, l) => {
                  l[n] = fromSet(sets[e.target.value]);
                })
              }
            >
              <option value="">Choose a set</option>
              {sets.map((s, i) => (
                <option key={i} value={i}>
                  {s.f === 'D' ? 'Doubles' : 'Singles'}: {s.label} ({s.i})
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="f">
          <label htmlFor={`${w}ab`}>Ability</label>
          <select
            id={`${w}ab`}
            value={m.a}
            onChange={(e) =>
              change((x) => {
                x.a = e.target.value;
              })
            }
          >
            {p.a.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
          <span className="dim">
            {A[m.a]?.d}
            {mega && (
              <>
                {' '}
                <b>Mega: {form.a[0]}.</b> {A[form.a[0]]?.d}
              </>
            )}
          </span>
        </div>
        <div className="f">
          <label id={`${w}il`}>Item</label>
          <button
            type="button"
            id={`${w}item`}
            aria-labelledby={`${w}il ${w}item`}
            onClick={() => pick({ type: 'item', w, n })}
          >
            <span>{m.i || 'Choose an item'}</span>
            <span aria-hidden="true">▾</span>
          </button>
          <span className="dim">{I[id(m.i)]?.d}</span>
        </div>
        <label>Moves</label>
        <div className="mv" style={{ marginTop: 4 }}>
          {m.mv.map((v, k) => {
            const x = M[v];
            return (
              <button key={k} type="button" onClick={() => pick({ type: 'move', w, n, k })}>
                {x ? (
                  <>
                    <TypeTag type={mtype(v, m)} />
                    <span>{x.name}</span>
                    <span className="dim num">
                      {x.c === '-' ? 'Status' : `${x.c === 'P' ? 'Phys' : 'Spec'} ${x.bp || 'varies'}`}
                    </span>
                  </>
                ) : (
                  <>
                    <span />
                    <span className="dim">Choose move {k + 1}</span>
                    <span />
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="f">
          <label htmlFor={`${w}nat`}>Nature (stat alignment)</label>
          <select
            id={`${w}nat`}
            value={m.nat}
            onChange={(e) =>
              change((x) => {
                x.nat = e.target.value;
              })
            }
          >
            {natureList().map((x) => (
              <option key={x.name} value={x.name}>
                {natureLabel(x)}
              </option>
            ))}
          </select>
        </div>
        <p className="left num">
          <b id={`${w}left`}>{66 - sum(m.sp)}</b> of 66 Stat Points left
        </p>
        <div className={mega ? 'sp num mg' : 'sp num'}>
          {mega && (
            <>
              <span />
              <span />
              <span />
              <div className="two dim">
                <span>Base</span>
                <span className="aft">Mega</span>
              </div>
            </>
          )}
          {SN.map((s, i) => (
            <StatRow
              key={s}
              w={w}
              i={i}
              member={m}
              base={base[i]}
              final={final[i]}
              mega={mega}
              onPoints={setPoints}
            />
          ))}
        </div>
        <div className="row" style={{ marginTop: 14 }}>
          {SPREADS.map((s) => (
            <button key={s[0]} type="button" onClick={() => applySpread(s)}>
              {s[0]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
