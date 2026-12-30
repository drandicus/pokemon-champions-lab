import { I, P } from '../lib/season.js';
import { SN, id } from '../lib/util.js';
import { abil, formOf, stats } from '../lib/pokemon.js';
import Badge from './Badge.jsx';

const STATUS = {
  brn: 'Burn',
  par: 'Paralysis',
  psn: 'Poison',
  tox: 'Bad poison',
  slp: 'Asleep',
  frz: 'Frozen',
};
const stoneName = (p) => I[p.stone].name;
const HpBar = ({ hp, w }) => (
  <div className="hpb">
    <i
      style={{ width: `${hp}%`, background: hp <= 25 ? 'var(--foe)' : w === 'me' ? 'var(--me)' : '#f1ebff' }}
    />
  </div>
);

/** One place on the field. Tapping it records that this Pokémon moved. */
export default function FieldSpot({
  x,
  w,
  selected,
  mode,
  moved,
  onMove,
  onSwitch,
  onFix,
  onMega,
  onUndoMega,
}) {
  if (!x)
    return (
      <div className={`spot ${w}`}>
        <p className="dim">Nobody here</p>
        <button type="button" onClick={onSwitch}>
          Send someone in
        </button>
      </div>
    );
  const { m, b } = x;
  const form = formOf(m, b, true);
  const max = stats(form, m)[0];
  const down = b.hp <= 0;
  const megas = b.form && P[b.form].stone ? [] : Object.values(P).filter((p) => p.of === m.p && p.stone);
  const canMega = w === 'me' ? megas.filter((p) => p.stone === id(m.i)) : megas;
  return (
    <div className={`spot ${w}${selected ? ' on' : ''}${down ? ' down' : ''}`}>
      <button
        type="button"
        className="who"
        aria-pressed={selected && mode === 'move'}
        disabled={down}
        onClick={onMove}
      >
        <Badge form={form} size={44} />
        <span>
          <b>{form.name}</b>
          <small>
            {down
              ? 'Fainted'
              : w === 'me'
                ? `${Math.round((b.hp / 100) * max)} of ${max} HP`
                : `${Math.round(b.hp)}% HP`}
            {moved && !down && ', moved'}
          </small>
        </span>
      </button>
      <HpBar hp={b.hp} w={w} />
      <div className="tags">
        <span>{abil(form, m)}</span>
        {b.st && <span className="hot">{STATUS[b.st]}</span>}
        {b.b.map(
          (v, i) =>
            v !== 0 && (
              <span key={i} className={v > 0 ? 'up' : 'hot'}>
                {SN[i + 1]} {v > 0 ? '+' : '−'}
                {Math.abs(v)}
              </span>
            ),
        )}
      </div>
      <div className="row">
        <button type="button" onClick={onSwitch} aria-pressed={selected && mode === 'switch'}>
          Switch
        </button>
        <button type="button" onClick={onFix} aria-pressed={selected && mode === 'fix'}>
          Correct
        </button>
        {!down &&
          canMega.map((p) => (
            <button key={p.id} type="button" onClick={() => onMega(p.id, stoneName(p))}>
              {p.name.slice(P[m.p].name.length + 1).replace('-', ' ')}
            </button>
          ))}
        {form.stone && (
          <button type="button" onClick={onUndoMega}>
            Undo Mega
          </button>
        )}
      </div>
    </div>
  );
}

FieldSpot.Choice = function Choice({ m, hp, w, onClick }) {
  return (
    <button type="button" disabled={hp <= 0} className={w} onClick={onClick}>
      <Badge form={P[m.p]} size={34} />
      <span>
        {P[m.p].name}
        <small>{hp <= 0 ? 'Fainted' : `${Math.round(hp)}%`}</small>
      </span>
    </button>
  );
};
