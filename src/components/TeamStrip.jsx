import { P } from '../lib/season.js';
import { formOf } from '../lib/pokemon.js';
import Badge from './Badge.jsx';

export default function TeamStrip({ members, selected, onSelect }) {
  return (
    <div className="strip">
      {members.map((m, i) => (
        <button key={i} type="button" aria-pressed={!!m && selected === i} onClick={() => onSelect(i)}>
          {m ? (
            <>
              <Badge form={formOf(m, null, true)} />
              <span>{P[m.p].name}</span>
              <small>{m.i || 'No item'}</small>
            </>
          ) : (
            <>
              <span className="plus" aria-hidden="true">
                +
              </span>
              Add
            </>
          )}
        </button>
      ))}
    </div>
  );
}
