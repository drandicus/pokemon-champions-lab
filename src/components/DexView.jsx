import { useMemo, useState } from 'react';
import { A, I, M, P, TYPES } from '../lib/season.js';
import { SN, id, sum } from '../lib/util.js';
import Badge from './Badge.jsx';
import Section from './Section.jsx';
import { TypeTag, TypeTags } from './TypeTag.jsx';

const KINDS = { p: 'Pokémon and forms', m: 'moves', i: 'items', a: 'abilities' };
const byName = (a, b) => a.name.localeCompare(b.name);
const total = (p) => sum(p.s);
const usage = (p) => p.u || 0;
const SORTS = [
  ['Most used', (a, b) => usage(b) - usage(a) || total(b) - total(a)],
  ['Name', byName],
  ['Base stat total', (a, b) => total(b) - total(a)],
  ...SN.map((s, i) => [`Highest ${s}`, (a, b) => b.s[i] - a.s[i]]),
  ['Slowest first', (a, b) => a.s[5] - b.s[5]],
];
const matchText = (q) => (x) => !q || id(x.name).includes(q) || id(x.d).includes(q);

function PokemonRow({ p, learns, onAdd }) {
  return (
    <div className="dx">
      <Badge form={p} size={46} />
      <div>
        <b>{p.name}</b> <TypeTags types={p.t} />
        <div className="dim">
          {p.a.join(', ')}
          {learns.length > 0 && `. Learns ${learns.map((v) => M[v].name).join(', ')}`}
          {p.u && `. ${p.u}% usage`}
        </div>
      </div>
      <div className="st num">
        {p.s.map((v, i) => (
          <span key={i}>
            <i style={{ '--h': `${Math.min(100, v / 1.8)}%` }} />
            {SN[i]}
            <br />
            <b>{v}</b>
          </span>
        ))}
      </div>
      {p.of ? (
        <span />
      ) : (
        <button type="button" onClick={() => onAdd(p.id)}>
          Add
        </button>
      )}
    </div>
  );
}

export default function DexView({ onAdd }) {
  const [kind, setKind] = useState('p');
  const [text, setText] = useState('');
  const [type, setType] = useState('');
  const [sort, setSort] = useState(0);
  const [limit, setLimit] = useState(40);
  const q = id(text);
  const set = (fn) => (e) => {
    fn(e.target.value);
    setLimit(40);
  };

  const { rows, moves } = useMemo(() => {
    if (kind === 'm')
      return {
        rows: Object.values(M)
          .filter((m) => (!type || m.t === type) && matchText(q)(m))
          .sort(byName),
      };
    if (kind !== 'p')
      return {
        rows: Object.values(kind === 'i' ? I : A)
          .filter(matchText(q))
          .sort(byName),
      };
    const moves = q.length > 2 ? Object.keys(M).filter((v) => v.startsWith(q)) : [];
    const rows = Object.values(P).filter(
      (p) =>
        (!type || p.t.includes(type)) &&
        (!q ||
          id(p.name).includes(q) ||
          p.a.some((a) => id(a).includes(q)) ||
          (p.m && moves.some((v) => p.m.includes(v)))),
    );
    return { rows: rows.sort(SORTS[sort][1]), moves };
  }, [kind, q, type, sort]);
  const shown = rows.slice(0, limit);

  return (
    <Section title="Everything legal this season" note={`${rows.length} ${KINDS[kind]}`}>
      <div className="row" style={{ marginBottom: 16 }}>
        <select id="dkind" aria-label="What to browse" value={kind} onChange={set(setKind)}>
          <option value="p">Pokémon</option>
          <option value="m">Moves</option>
          <option value="i">Items</option>
          <option value="a">Abilities</option>
        </select>
        <input
          id="dq"
          type="search"
          placeholder="Search name, move or ability"
          aria-label="Search"
          style={{ flex: '1 1 220px' }}
          value={text}
          onChange={set(setText)}
        />
        {(kind === 'p' || kind === 'm') && (
          <select id="dt" aria-label="Type" value={type} onChange={set(setType)}>
            <option value="">Any type</option>
            {TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        )}
        {kind === 'p' && (
          <select id="ds" aria-label="Sort by" value={sort} onChange={set((v) => setSort(Number(v)))}>
            {SORTS.map(([label], i) => (
              <option key={label} value={i}>
                {label}
              </option>
            ))}
          </select>
        )}
      </div>
      {!rows.length && <p className="dim">Nothing matches. Try a shorter search.</p>}
      {kind === 'p' ? (
        shown.map((p) => (
          <PokemonRow
            key={p.id}
            p={p}
            onAdd={onAdd}
            learns={
              q && p.m && !id(p.name).includes(q) ? moves.filter((v) => p.m.includes(v)).slice(0, 2) : []
            }
          />
        ))
      ) : (
        <div className="lst">
          {shown.map((x) => (
            <div key={x.id || x.name}>
              {kind === 'm' && (
                <>
                  <TypeTag type={x.t} />{' '}
                </>
              )}
              <b>{x.name}</b>
              {kind === 'm' && (
                <span className="dim num">
                  {' '}
                  {x.c === '-'
                    ? 'Status'
                    : `${x.c === 'P' ? 'Physical' : 'Special'} ${x.bp || 'varies'}`},{' '}
                  {x.acc ? `${x.acc}% accuracy` : 'never misses'}
                  {x.pr !== 0 && `, priority ${x.pr}`}
                </span>
              )}
              <p style={{ fontSize: 15 }}>{x.d}</p>
            </div>
          ))}
        </div>
      )}
      {rows.length > limit && (
        <div className="row" style={{ paddingTop: 16 }}>
          <button type="button" onClick={() => setLimit(limit + 60)}>
            Show more ({rows.length - limit} left)
          </button>
        </div>
      )}
    </Section>
  );
}
