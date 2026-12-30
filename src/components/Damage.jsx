import { useState } from 'react';
import { M } from '../lib/season.js';
import { formOf, mtype } from '../lib/pokemon.js';
import { attackRows } from '../lib/battle.js';
import Badge from './Badge.jsx';
import { TypeTag } from './TypeTag.jsx';

function Hit({ hit, color, onExplain }) {
  if (!hit) return <span className="dim">No effect</span>;
  const width = (v) => `${Math.min(100, v)}%`;
  return (
    <button type="button" className="hit" onClick={() => onExplain(hit.explain())}>
      <div className="hb">
        <i
          style={{
            width: width(hit.hi),
            background: `repeating-linear-gradient(115deg,${color} 0 3px,transparent 3px 6px)`,
          }}
        />
        <i style={{ width: width(hit.lo), background: color }} />
        {hit.hpLeft < 100 && <u style={{ left: `calc(${hit.hpLeft}% - 3px)` }} />}
      </div>
      <span className="num">
        <b>
          {hit.lo.toFixed(1)}–{hit.hi.toFixed(1)}%
        </b>{' '}
        {hit.ko}
      </span>
    </button>
  );
}

function Attacker({ board, x, targets, format, onExplain }) {
  const form = formOf(x.m, x.b);
  const status = x.m.mv.filter((v) => v && M[v].c === '-').map((v) => M[v].name);
  return (
    <div className="atk" style={{ '--n': targets.length }}>
      <h3>
        <Badge form={form} size={34} />
        {form.name} attacks
      </h3>
      <div className="dr">
        <span className="dim">Move</span>
        {targets.map((t) => (
          <b key={t.k}>{formOf(t.m, t.b, true).name}</b>
        ))}
      </div>
      {attackRows(board, x, targets, format).map(({ move, cells }) => (
        <div className="dr" key={move}>
          <span>
            <TypeTag type={mtype(move, x.m)} /> <b>{M[move].name}</b>
            {M[move].pr !== 0 && (
              <span className="dim">
                {' '}
                priority {M[move].pr > 0 && '+'}
                {M[move].pr}
              </span>
            )}
          </span>
          {cells.map((h, i) => (
            <Hit
              key={i}
              hit={h}
              color={x.w === 'me' ? 'var(--meink)' : 'var(--foeink)'}
              onExplain={onExplain}
            />
          ))}
        </div>
      ))}
      {status.length > 0 && (
        <p className="dim" style={{ paddingTop: 8 }}>
          Also knows {status.join(', ')}.
        </p>
      )}
    </div>
  );
}

export default function Damage({ board, onField, format }) {
  const [explained, setExplained] = useState('');
  const { me, foe } = onField;
  if (!me.length || !foe.length) return <p className="dim">Put a Pokémon on each side of the field.</p>;
  return (
    <>
      <div id="calcline" role="status">
        {explained || 'Press any damage bar to see how it was worked out.'}
      </div>
      <div id="dmg">
        {[...me, ...foe].map((x) => (
          <Attacker
            key={x.w + x.k}
            board={board}
            x={x}
            targets={x.w === 'me' ? foe : me}
            format={format}
            onExplain={setExplained}
          />
        ))}
      </div>
    </>
  );
}
