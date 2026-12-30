import { useMemo, useState } from 'react';
import { M, NAT, P } from '../lib/season.js';
import { SN, STAT_NAMES } from '../lib/util.js';
import { defenceFits, likelySets, record, seenFor } from '../lib/bulk.js';
import { TypeTag } from './TypeTag.jsx';

const points = (sp) =>
  sp
    .map((v, i) => (v ? `${v} ${SN[i]}` : ''))
    .filter(Boolean)
    .join(', ') || 'no Stat Points';

/** One stat's possibilities: HP down the side, nature across, fitting points in each box. */
function FitTable({ fit }) {
  const name = STAT_NAMES[fit.stat];
  return (
    <div>
      <h4>{name}</h4>
      {!fit.exact && (
        <p className="warn">
          Nothing legal matches exactly. These come closest, about {fit.miss.toFixed(1)}% off. Check the item,
          stat changes and field, or whether it was a critical hit.
        </p>
      )}
      <table className="fitgrid num">
        <thead>
          <tr>
            <th className="name">HP points</th>
            <th>Lowers {SN[fit.stat]}</th>
            <th>Neutral nature</th>
            <th>Raises {SN[fit.stat]}</th>
          </tr>
        </thead>
        <tbody>
          {fit.rows.map((r) => (
            <tr key={r.hp}>
              <th className="name">{r.hp}</th>
              {r.cells.map((c, i) => (
                <td key={i} className={c ? 'fit' : ''}>
                  {c ? (c.lo === c.hi ? c.lo : `${c.lo}–${c.hi}`) : '–'}
                  <span aria-hidden="true">
                    {c && (
                      <i
                        style={{ left: `${(c.lo / 33) * 100}%`, width: `${((c.hi - c.lo + 1) / 33) * 100}%` }}
                      />
                    )}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Enter the damage you saw and get the Stat Points that would explain it. */
export default function Results({ calc, chosen, change }) {
  const [pct, setPct] = useState('');
  const foe = calc.foe[0];
  const name = P[foe.p].name;
  const mine = chosen?.w === 'me' && chosen.h;
  const seen = useMemo(() => seenFor(calc), [calc]);
  const found = useMemo(
    () => (seen.length ? { fits: defenceFits(seen, foe), likely: likelySets(seen, foe) } : null),
    [seen, foe],
  );
  const value = Number(pct);
  const ok = mine && pct !== '' && value > 0 && value <= 100;

  const save = (e) => {
    e.preventDefault();
    if (!ok) return;
    change((c) => record(c, chosen.mv, value));
    setPct('');
  };
  const use = (set) =>
    change((c) => {
      c.foe[0].sp = [...set.sp];
      c.foe[0].nat = set.nat;
    });

  return (
    <section className="results">
      <div className="wrap">
        <header>
          <h2>Results</h2>
          <p className="dim">
            Enter the damage you saw and this works out which Stat Points {name} could have.
          </p>
        </header>
        <form className="row saw" onSubmit={save}>
          {mine ? (
            <>
              <label htmlFor="saw">
                {M[chosen.mv].name} from {P[calc.me[0].p].name} did
              </label>
              <input
                id="saw"
                type="number"
                inputMode="decimal"
                min="0.1"
                max="100"
                step="any"
                value={pct}
                onChange={(e) => setPct(e.target.value)}
              />
              <span>% to {name}</span>
              <button type="submit" className="go" disabled={!ok}>
                Add result
              </button>
            </>
          ) : (
            <p>Tap one of {P[calc.me[0].p].name}'s moves above, then enter the damage it did.</p>
          )}
        </form>
        {found && (
          <>
            <ul className="saws">
              {seen.map((x) => (
                <li key={x.id}>
                  <span>
                    <TypeTag type={M[x.mv].t} /> {P[x.by.p].name}'s {M[x.mv].name}:{' '}
                    <b className="num">{x.pct}%</b>
                    {x.crit && <span className="dim"> critical hit</span>}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${M[x.mv].name}, ${x.pct}%`}
                    onClick={() =>
                      change((c) => {
                        c.seen = c.seen.filter((y) => y.id !== x.id);
                      })
                    }
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            <div className="cols">
              <div className="stack2">
                <h3>What fits</h3>
                <p className="dim">
                  Each box shows the points that match for that much HP and nature. A dash means none do.
                  Assumes {foe.i ? `it holds ${foe.i}` : 'no item'}.
                </p>
                {found.fits.map((fit) => (
                  <FitTable key={fit.stat} fit={fit} />
                ))}
              </div>
              <div className="stack2">
                <h3>Likeliest sets</h3>
                <p className="dim">
                  Common sets that explain the damage come first. These also consider other items, such as
                  Assault Vest.
                </p>
                {found.likely.misfit.length > 0 ? (
                  <p className="warn">
                    No full set explains every result. Remove one that may be wrong, or check the conditions.
                  </p>
                ) : (
                  <ol className="sets">
                    {found.likely.top.map((t) => (
                      <li key={t.nat + t.sp.join()}>
                        <span>
                          <b>{t.name || 'Custom spread'}</b>
                          <br />
                          {t.nat}
                          {NAT[t.nat].up > 0 && NAT[t.nat].up !== NAT[t.nat].dn && ` (+${SN[NAT[t.nat].up]})`}
                          , {points(t.sp)}
                        </span>
                        <button type="button" onClick={() => use(t)}>
                          Use this
                        </button>
                      </li>
                    ))}
                  </ol>
                )}
                <p className="dim">
                  Item guess:{' '}
                  {found.likely.items.map(([i, w]) => `${i || 'none'} ${Math.round(w * 100)}%`).join(', ')}
                </p>
                {seen.length === 1 && (
                  <p>
                    One result leaves a lot open. Add another, ideally one physical and one special move, to
                    narrow it down.
                  </p>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
