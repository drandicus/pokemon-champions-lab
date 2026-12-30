import { useRef, useState } from 'react';
import { P } from '../lib/season.js';
import { findPokemon } from '../lib/search.js';
import Badge from './Badge.jsx';

/**
 * Type a few letters, press Enter, repeat. Also takes a whole list separated by commas or new lines.
 * onAdd gets a list of ids. usual: suggest the most used Pokémon before anything is typed.
 */
export default function QuickAdd({ foes, onAdd, full, usual = true }) {
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const box = useRef(null);
  const taken = new Set(foes.filter(Boolean).map((m) => P[m.p].n));
  const left = 6 - taken.size;
  const matches = text || usual ? findPokemon(text, (p) => taken.has(p.n)).slice(0, 8) : [];

  const add = (ids) => {
    onAdd(ids);
    setText('');
    box.current.focus();
  };
  const type = (value) => {
    setNote('');
    if (!/[,;\n]/.test(value)) {
      setText(value);
      return;
    }
    const words = value
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const found = words.map((x) => findPokemon(x)[0]?.id);
    const missing = words.filter((_, i) => !found[i]);
    add(found.filter(Boolean));
    if (missing.length) setNote(`Not found: ${missing.join(', ')}`);
  };

  if (!left) return full ? <p style={{ marginBottom: 14 }}>{full}</p> : null;
  return (
    <div className="qa">
      <div className="row">
        <input
          ref={box}
          id="quick"
          type="text"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck="false"
          enterKeyHint="next"
          className="grow"
          placeholder="Type a few letters, then Enter"
          aria-label="Add an opposing Pokémon"
          value={text}
          onChange={(e) => type(e.target.value)}
          onPaste={(e) => {
            const t = e.clipboardData.getData('text');
            if (/\n/.test(t)) {
              e.preventDefault();
              type(t);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && matches[0]) {
              e.preventDefault();
              add([matches[0].id]);
            }
          }}
        />
        <span className="num">{6 - left} of 6</span>
      </div>
      <div className="chips">
        {matches.map((p, i) => (
          <button
            key={p.id}
            type="button"
            className={text && i === 0 ? 'first' : ''}
            onClick={() => add([p.id])}
          >
            <Badge form={p} size={26} />
            {p.name}
          </button>
        ))}
        {!!text && !matches.length && <span>No match. Try fewer letters.</span>}
      </div>
      {note && <p role="status">{note}</p>}
    </div>
  );
}
