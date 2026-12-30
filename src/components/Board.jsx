import { P } from '../lib/season.js';
import { SN, range } from '../lib/util.js';
import { ON, abil, formOf, forms } from '../lib/pokemon.js';
import { LASTS, active, switchIn } from '../lib/battle.js';
import { listOf } from '../lib/store.js';
import { has } from '../lib/synergy.js';

const STATUS = {
  '': 'Healthy',
  brn: 'Burned',
  par: 'Paralyzed',
  psn: 'Poisoned',
  tox: 'Badly poisoned',
  slp: 'Asleep',
  frz: 'Frozen',
};
const BOOSTS = range(13).map((i) => 6 - i);

const Toggle = ({ id, label, on, set }) => (
  <label className="tg">
    <input type="checkbox" id={id} checked={!!on} onChange={(e) => set(Number(e.target.checked))} />
    {label}
  </label>
);

/** Corrects one active Pokémon by hand: HP, status, stat stages, form. */
export function ActiveCard({ w, k, board, members, edit }) {
  const x = active(board, members, w, k);
  if (!x) return null;
  const { m, b } = x;
  const form = formOf(m, b, true);
  const ability = abil(form, m);
  const otherForms = forms(m);
  const canMega = otherForms.some((p) => p.stone);
  const key = `b${w}${k}`;
  const change = (fn, tag) => edit((d) => fn(d.B[w][k], d), { undo: tag ? `${key}${tag}` : true });
  return (
    <div className="fix">
      <div className="row num">
        <label htmlFor={`${key}h`}>HP {Math.round(b.hp)}%</label>
        <input
          type="range"
          id={`${key}h`}
          min="0"
          max="100"
          value={Math.round(b.hp)}
          style={{
            flex: '1 1 110px',
            padding: 0,
            border: 0,
            accentColor: w === 'foe' ? 'var(--foeink)' : 'var(--meink)',
          }}
          onChange={(e) =>
            change((y) => {
              y.hp = Number(e.target.value);
            }, 'hp')
          }
        />
        <select
          id={`${key}t`}
          aria-label="Status"
          value={b.st}
          style={{ flex: '0 1 150px' }}
          onChange={(e) =>
            change((y) => {
              y.st = e.target.value;
            })
          }
        >
          {Object.entries(STATUS).map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <div className="bo">
        {SN.slice(1).map((s, i) => (
          <label key={s}>
            {s}
            <select
              id={`${key}b${i}`}
              value={b.b[i]}
              onChange={(e) =>
                change((y) => {
                  y.b[i] = Number(e.target.value);
                })
              }
            >
              {BOOSTS.map((v) => (
                <option key={v} value={v}>
                  {v > 0 ? '+' : v < 0 ? '−' : ''}
                  {Math.abs(v)}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        {otherForms.length > 0 && (
          <select
            id={`${key}f`}
            aria-label="Form"
            value={b.form || (canMega ? form.id : '')}
            onChange={(e) =>
              change((y, d) => {
                y.form = e.target.value;
                switchIn(d.B, listOf(d, w), w, k);
              })
            }
          >
            {!canMega && <option value="">Usual battle form</option>}
            {[P[m.p], ...otherForms].map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
        {ON.includes(ability) && (
          <Toggle
            id={`${key}o`}
            label={`${ability} active`}
            on={b.on}
            set={(v) =>
              change((y) => {
                y.on = v;
              })
            }
          />
        )}
        {(ability === 'Supreme Overlord' || has(m, 'lastrespects')) && (
          <label className="tg">
            Fainted allies{' '}
            <select
              id={`${key}a`}
              value={b.ko}
              style={{ minHeight: 34 }}
              onChange={(e) =>
                change((y) => {
                  y.ko = Number(e.target.value);
                })
              }
            >
              {[0, 1, 2, 3].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        )}
      </div>
    </div>
  );
}

const SIDE = [
  ['tw', 'Tailwind'],
  ['hh', 'Helping Hand', 'D'],
  ['fg', 'Friend Guard', 'D'],
  ['ref', 'Reflect'],
  ['ls', 'Light Screen'],
  ['av', 'Aurora Veil'],
  ['sr', 'Stealth Rock'],
];

/** Switches for everything on the field. Timed effects start with their usual number of turns, shown if `timed`. */
export function FieldSettings({ board, format, edit, timed = true, names = ['Your side', 'Their side'] }) {
  const change = (fn) => edit((d) => fn(d.B), { undo: true });
  const label = (name, left) => (timed && left > 1 ? `${name}, ${left} turns` : name);
  const side = (key, title) => (
    <fieldset>
      <legend>{title}</legend>
      {SIDE.filter((s) => !s[2] || s[2] === format).map(([k, name]) => (
        <Toggle
          key={k}
          id={`f${key}${k}`}
          label={label(name, board[key][k])}
          on={board[key][k]}
          set={(v) =>
            change((B) => {
              B[key][k] = v ? LASTS[k] || 1 : 0;
            })
          }
        />
      ))}
    </fieldset>
  );
  return (
    <div className="fld" style={{ marginTop: 14 }}>
      <fieldset>
        <legend>Whole field</legend>
        <select
          id="fw"
          aria-label="Weather"
          value={board.w}
          onChange={(e) =>
            change((B) => {
              B.w = e.target.value;
              B.wt = LASTS.weather;
            })
          }
        >
          <option value="">No weather</option>
          {['Sun', 'Rain', 'Sand', 'Snow'].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <select
          id="ft"
          aria-label="Terrain"
          value={board.t}
          onChange={(e) =>
            change((B) => {
              B.t = e.target.value;
              B.tt = LASTS.terrain;
            })
          }
        >
          <option value="">No terrain</option>
          {['Grassy', 'Psychic', 'Electric', 'Misty'].map((v) => (
            <option key={v} value={v}>
              {v} Terrain
            </option>
          ))}
        </select>
        <Toggle
          id="ftr"
          label={label('Trick Room', board.tr)}
          on={board.tr}
          set={(v) =>
            change((B) => {
              B.tr = v ? LASTS.tr : 0;
            })
          }
        />
        <Toggle
          id="fgrav"
          label="Gravity"
          on={board.grav}
          set={(v) =>
            change((B) => {
              B.grav = v ? LASTS.grav : 0;
            })
          }
        />
        <Toggle
          id="fcrit"
          label="Critical hits"
          on={board.crit}
          set={(v) =>
            change((B) => {
              B.crit = v;
            })
          }
        />
      </fieldset>
      {side('sm', names[0])}
      {side('sf', names[1])}
    </div>
  );
}
