import { useMemo, useState } from 'react';
import { M, P } from '../lib/season.js';
import { range } from '../lib/util.js';
import { formOf, mtype } from '../lib/pokemon.js';
import { other } from '../lib/battle.js';
import {
  addFoes,
  asLab,
  choose,
  clearConditions,
  details,
  hitRange,
  intoEach,
  lookOf,
  megaChoices,
  results,
  setFoes,
  speeds,
  strongest,
  swapSides,
  toggleMega,
} from '../lib/calculator.js';
import Badge from './Badge.jsx';
import { ActiveCard, FieldSettings } from './Board.jsx';
import MemberEditor from './MemberEditor.jsx';
import QuickAdd from './QuickAdd.jsx';
import Results from './Results.jsx';
import { TypeTag } from './TypeTag.jsx';

const SIDES = ['me', 'foe'];
const COLOR = { me: 'var(--meink)', foe: 'var(--foeink)' };
/** The type a move really has here: Weather Ball in sun is Fire. */
const typeNow = (mv, m, h) => h?.r.move.type || mtype(mv, m);
const width = (v) => `${Math.min(100, v)}%`;

function DamageBar({ h, color, hpLeft }) {
  return (
    <div className="hb">
      <i
        style={{
          width: width(h.hi),
          background: `repeating-linear-gradient(115deg,${color} 0 3px,transparent 3px 6px)`,
        }}
      />
      <i style={{ width: width(h.lo), background: color }} />
      {hpLeft < 100 && <u style={{ left: `calc(${hpLeft}% - 3px)` }} />}
    </div>
  );
}

/** The chosen move in full: percent, HP, knockout chance and every roll. */
function Headline({ x, calc }) {
  const [copied, setCopied] = useState('');
  if (!x) return <p className="headline">Neither Pokémon has a move that does damage here.</p>;
  const { w, mv, h } = x;
  const attacker = formOf(calc[w][0], calc.B[w][0]).name;
  const defender = formOf(calc[other(w)][0], calc.B[other(w)][0], true).name;
  if (!h) return <p className="headline">{`${attacker}'s ${M[mv].name} has no effect on ${defender}.`}</p>;
  const d = details(h);
  const extra = [d.recovery, d.recoil].filter(Boolean).join('. ');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(d.text);
      setCopied(d.text);
    } catch {
      setCopied('');
    }
  };
  return (
    <div className={`headline ${w}`} aria-live="polite">
      <p>
        <TypeTag type={typeNow(mv, calc[w][0], h)} /> <b>{M[mv].name}</b> from {attacker} into {defender}
      </p>
      <div className="big num">
        <strong>
          {h.lo.toFixed(1)}–{h.hi.toFixed(1)}%
        </strong>
        <span>
          {d.min}–{d.max} damage, {d.nowHp < d.maxHp ? `${d.nowHp} of ${d.maxHp}` : d.maxHp} HP
          <b>{d.ko ? d.ko[0].toUpperCase() + d.ko.slice(1) : 'No quick knockout'}</b>
        </span>
      </div>
      <DamageBar h={h} color={COLOR[w]} hpLeft={calc.B[other(w)][0].hp} />
      {d.rolls && (
        <p className="rolls num">
          Rolls:{' '}
          {d.rolls.map((r, i) => (
            <span key={i} className={r >= d.nowHp ? 'kill' : ''}>
              {r}
            </span>
          ))}
        </p>
      )}
      {extra && <p className="dim">{extra}</p>}
      <div className="row line">
        <span className="dim">{d.text}</span>
        <button type="button" onClick={copy}>
          {copied === d.text ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
}

function MoveList({ w, list, calc, chosen, onChoose, onHits, onChange, onMega }) {
  const a = formOf(calc[w][0], calc.B[w][0]);
  return (
    <div>
      <h3 className="vs">
        <Badge form={a} size={34} />
        <span>{a.name}</span>
        {megaChoices(calc[w][0]).map((p) => (
          <button
            key={p.id}
            type="button"
            className={w}
            aria-pressed={calc.B[w][0].form === p.id}
            onClick={() => onMega(p.id)}
          >
            {p.name.slice(P[p.of].name.length + 1).replace('-', ' ')}
          </button>
        ))}
        <button type="button" onClick={onChange}>
          Change
        </button>
      </h3>
      {!list.length && <p className="dim">No damaging moves in this set.</p>}
      {list.map(({ mv, h }) => {
        const n = hitRange(mv);
        return (
          <div key={mv} className="mrow">
            <button
              type="button"
              aria-pressed={chosen?.w === w && chosen.mv === mv}
              className={w}
              onClick={() => onChoose({ w, mv })}
            >
              <span className="mname">
                <TypeTag type={typeNow(mv, calc[w][0], h)} />
                {M[mv].name}
              </span>
              <b className="num">{h ? `${h.lo.toFixed(1)}–${h.hi.toFixed(1)}%` : 'No effect'}</b>
              {h && <DamageBar h={h} color={COLOR[w]} hpLeft={100} />}
            </button>
            {n && (
              <label>
                Hits{' '}
                <select
                  id={`hits${w}${mv}`}
                  value={calc.hits[mv] || ''}
                  onChange={(e) => onHits(mv, Number(e.target.value))}
                >
                  <option value="">Usual</option>
                  {range(n[1] - n[0] + 1).map((i) => (
                    <option key={i} value={n[0] + i}>
                      {n[0] + i}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Both teams, one tap each: who attacks and who takes it. */
function Teams({ lab, calc, each, mv, change, openImport }) {
  const { state, team } = lab;
  const theirs = calc.foes.some(Boolean);
  const fromBattle = !state.foeSample && state.foe.some(Boolean);
  const current = (w, m, i) => calc.at[w] === i && calc[w][0].p === m.p;
  return (
    <div className="cols teams">
      <div>
        <h3>Your team</h3>
        <div className="chips big">
          {team.m.map(
            (m, i) =>
              m && (
                <button
                  key={i}
                  type="button"
                  className="me"
                  aria-pressed={current('me', m, i)}
                  onClick={() => change((c) => choose(c, 'me', i, m))}
                >
                  <Badge form={lookOf(calc, 'me', i, m)} size={34} />
                  {P[m.p].name}
                </button>
              ),
          )}
          {!team.m.some(Boolean) && <p className="dim">Your current team is empty.</p>}
        </div>
      </div>
      <div>
        <div className="row th3">
          <h3>Their team</h3>
          {fromBattle && !theirs && (
            <button type="button" onClick={() => change((c) => setFoes(c, state.foe))}>
              Use the one from Battle
            </button>
          )}
          <button type="button" onClick={openImport}>
            Paste a team
          </button>
          {theirs && (
            <button type="button" onClick={() => change((c) => setFoes(c, []))}>
              Clear
            </button>
          )}
        </div>
        {theirs && (
          <>
            <div className="chips big" id="foes">
              {calc.foes.map(
                (m, i) =>
                  m && (
                    <button
                      key={i}
                      type="button"
                      className="foe"
                      aria-pressed={current('foe', m, i)}
                      onClick={() => change((c) => choose(c, 'foe', i, c.foes[i]))}
                    >
                      <Badge form={lookOf(calc, 'foe', i, m)} size={34} />
                      <span>
                        {P[m.p].name}
                        <small className="num">
                          {each[i].h
                            ? `${Math.round(each[i].h.lo)}–${Math.round(each[i].h.hi)}%`
                            : 'No effect'}
                          {!mv && each[i].h && ` ${M[each[i].mv].name}`}
                        </small>
                      </span>
                    </button>
                  ),
              )}
            </div>
            <p className="dim">
              {mv
                ? `${M[mv].name} into each of them.`
                : 'Your strongest hit on each. Tap a move below to compare just that one.'}
            </p>
          </>
        )}
        <QuickAdd foes={calc.foes} onAdd={(ids) => change((c) => addFoes(c, ids))} usual={false} />
      </div>
    </div>
  );
}

export default function CalcView({ lab, pick, openImport }) {
  const { state, edit, undo, canUndo } = lab;
  const { calc } = state;
  const { B, f } = calc;
  const [picked, setPicked] = useState(null); // { w, mv }
  const lists = useMemo(() => ({ me: results(calc, 'me'), foe: results(calc, 'foe') }), [calc]);
  const chosen =
    (picked && lists[picked.w].find((x) => x.mv === picked.mv)) ||
    strongest(lists.me) ||
    strongest(lists.foe) ||
    lists.me[0] ||
    lists.foe[0];

  // The shared editors expect a team and an opponent, so they get the calculator dressed up as one.
  const editCalc = (fn, options) => edit((d) => fn(asLab(d)), options);
  const change = (fn) => edit((d) => fn(d.calc), { undo: true });
  // The numbers on their team follow the move you picked, or your strongest hit on each.
  const mv = picked?.w === 'me' && chosen?.w === 'me' ? chosen.mv : '';
  const each = useMemo(() => intoEach(calc, mv), [calc, mv]);
  const v = speeds(calc);
  const name = (w) => formOf(calc[w][0], B[w][0], true).name;
  const first = v.me === v.foe ? null : v.me > v.foe !== !!B.tr ? 'me' : 'foe';

  return (
    <div className="calc">
      <div className="side bar2">
        <div className="wrap">
          <div className="row">
            <h2 className="grow">Damage calculator</h2>
            <select
              id="cfmt"
              aria-label="Battle format"
              value={f}
              onChange={(e) =>
                change((c) => {
                  c.f = e.target.value;
                })
              }
            >
              <option value="D">Doubles</option>
              <option value="S">Singles</option>
            </select>
            <button
              type="button"
              onClick={() => {
                change(swapSides);
                setPicked(null);
              }}
            >
              Swap sides
            </button>
            <button type="button" onClick={undo} disabled={!canUndo}>
              Undo
            </button>
            <button
              type="button"
              onClick={() => {
                change(clearConditions);
              }}
            >
              Clear conditions
            </button>
          </div>
        </div>
      </div>
      <div className="wrap" style={{ paddingBlock: '22px 34px' }}>
        <Teams lab={lab} calc={calc} each={each} mv={mv} change={change} openImport={openImport} />
        <Headline x={chosen} calc={calc} />
        <div className="cols">
          {SIDES.map((w) => (
            <MoveList
              key={w}
              w={w}
              list={lists[w]}
              calc={calc}
              chosen={chosen}
              onChange={() => pick({ type: 'pokemon', w, n: 0 })}
              onMega={(form) => change((c) => toggleMega(c, w, form))}
              onChoose={setPicked}
              onHits={(mv, n) =>
                change((c) => {
                  if (n) c.hits[mv] = n;
                  else delete c.hits[mv];
                })
              }
            />
          ))}
        </div>
        <p className="who1 num">
          {first ? (
            <>
              <b className={first}>{name(first)}</b> moves first: {v[first]} Speed against {v[other(first)]}
              {B.tr ? ', in Trick Room' : ''}.
            </>
          ) : (
            <>Speed tie at {v.me}.</>
          )}
        </p>
      </div>
      <Results key={`${calc.at.foe}${calc.foe[0].p}`} calc={calc} chosen={chosen} change={change} />
      <section>
        <div className="wrap">
          <h2>Field</h2>
          <FieldSettings
            board={B}
            format={f}
            edit={editCalc}
            timed={false}
            names={SIDES.map((w) => `${P[calc[w][0].p].name}'s side`)}
          />
          {f === 'D' && (
            <label className="tg" style={{ marginTop: 12 }}>
              <input
                type="checkbox"
                id="cone"
                checked={!!calc.one}
                onChange={(e) =>
                  change((c) => {
                    c.one = Number(e.target.checked);
                  })
                }
              />
              Spread moves hit only one target
            </label>
          )}
        </div>
      </section>
      <section>
        <div className="wrap cols">
          {SIDES.map((w) => (
            <div key={w} className={`half ${w}`}>
              <MemberEditor w={w} n={0} member={calc[w][0]} format={f} edit={editCalc} pick={pick} fixed />
              <h3 style={{ margin: '24px 0 10px' }}>Condition</h3>
              <ActiveCard w={w} k={0} board={B} members={calc[w]} edit={editCalc} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
