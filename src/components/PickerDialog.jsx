import { useState } from 'react';
import { I, M, P } from '../lib/season.js';
import { findPokemon } from '../lib/search.js';
import { id } from '../lib/util.js';
import { setsFor } from '../lib/pokemon.js';
import { nm } from '../lib/synergy.js';
import Badge from './Badge.jsx';
import Dialog from './Dialog.jsx';
import { TypeTag } from './TypeTag.jsx';

// Each list returns rows of { value, icon, name, detail, side }.
function pokemonRows(text) {
  const q = id(text);
  const moves = q.length > 2 ? Object.keys(M).filter((v) => v.startsWith(q)) : [];
  const byName = findPokemon(text);
  const byOther = q
    ? findPokemon('').filter(
        (p) =>
          !byName.includes(p) &&
          (p.t.some((t) => id(t) === q) ||
            p.a.some((a) => id(a).includes(q)) ||
            moves.some((v) => p.m.includes(v))),
      )
    : [];
  return [...byName, ...byOther].map((p) => ({
    value: p.id,
    icon: <Badge form={p} size={40} />,
    name: p.name,
    detail: `${p.t.join(' / ')}. ${p.a.join(', ')}`,
    side: p.u ? `${p.u}%` : '',
  }));
}
function itemRows(q, members, n, format) {
  const m = members[n];
  const common = new Set(setsFor(m.p, format).map((s) => id(s.i)));
  const holder = (item) => members.find((x, i) => x && i !== n && id(x.i) === item);
  return Object.values(I)
    .filter((x) => (!x.mega || x.mega[m.p]) && (!q || x.id.includes(q) || id(x.d).includes(q)))
    .sort(
      (a, b) =>
        (q ? b.id.startsWith(q) - a.id.startsWith(q) : 0) ||
        !!b.mega - !!a.mega ||
        common.has(b.id) - common.has(a.id) ||
        a.name.localeCompare(b.name),
    )
    .map((x) => ({
      value: x.name,
      icon: <span />,
      name: x.name,
      detail: x.d,
      side: holder(x.id) ? `Held by ${nm(holder(x.id))}` : common.has(x.id) ? 'Common' : '',
    }));
}
function moveRows(q, m, k, format) {
  const common = new Set(setsFor(m.p, format).flatMap((s) => s.mv.map(id)));
  return P[m.p].m
    .map((v) => M[v])
    .filter(
      (x) =>
        !m.mv.some((v, i) => v === x.id && i !== k) &&
        (!q || x.id.includes(q) || id(x.t) === q || id(x.d).includes(q)),
    )
    .sort(
      (a, b) =>
        (q ? b.id.startsWith(q) - a.id.startsWith(q) : 0) ||
        common.has(b.id) - common.has(a.id) ||
        a.name.localeCompare(b.name),
    )
    .map((x) => ({
      value: x.id,
      icon: <TypeTag type={x.t} />,
      name: x.name,
      detail: x.d,
      side: (
        <>
          {x.c === '-' ? 'Status' : `${x.c === 'P' ? 'Phys' : 'Spec'} ${x.bp || 'varies'}`}
          <br />
          {common.has(x.id) ? 'Common' : ''}
        </>
      ),
    }));
}

const TEXT = {
  pokemon: ['Choose a Pokémon', 'Name, type, ability or move'],
  item: ['Choose an item', 'Item name or effect'],
  move: ['Choose a move', 'Move name, type or effect'],
};

export default function PickerDialog({ target, members, format, onChoose, onClose }) {
  const [text, setText] = useState('');
  const q = id(text);
  const { type, n, k } = target;
  const rows =
    type === 'pokemon'
      ? pokemonRows(q)
      : type === 'item'
        ? itemRows(q, members, n, format)
        : moveRows(q, members[n], k, format);
  const [title, hint] = TEXT[type];
  const search = (
    <input
      id="pq"
      type="search"
      aria-label="Search the list"
      placeholder={hint}
      autoComplete="off"
      data-focus
      value={text}
      onChange={(e) => setText(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && rows[0]) {
          e.preventDefault();
          onChoose(rows[0].value);
        }
      }}
    />
  );
  return (
    <Dialog title={title} header={search} onClose={onClose}>
      <div id="plist" key={q}>
        {rows.slice(0, 120).map((r) => (
          <button key={r.value} type="button" onClick={() => onChoose(r.value)}>
            {r.icon}
            <span>
              {r.name}
              <small>{r.detail}</small>
            </span>
            <span className="dim num" style={{ textAlign: 'right' }}>
              {r.side}
            </span>
          </button>
        ))}
        {!rows.length && (
          <p className="dim" style={{ padding: 12 }}>
            Nothing matches. Try a shorter search.
          </p>
        )}
        {rows.length > 120 && (
          <p className="dim" style={{ padding: 8 }}>
            {rows.length - 120} more. Type to narrow the list.
          </p>
        )}
      </div>
    </Dialog>
  );
}
