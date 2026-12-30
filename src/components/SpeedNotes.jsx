import { useState } from 'react';
import { P } from '../lib/season.js';
import { formOf } from '../lib/pokemon.js';
import { describeConditions, firstChance } from '../lib/infer.js';
import NamedBadge from './NamedBadge.jsx';
import Section from './Section.jsx';

const none = { tw: 0 };
const wind = { tw: 1 };
const CASES = {
  now: ['Right now', null],
  normal: ['Normal', { sm: none, sf: none, tr: 0 }],
  mine: ['Your Tailwind', { sm: wind, sf: none, tr: 0 }],
  theirs: ['Their Tailwind', { sm: none, sf: wind, tr: 0 }],
  both: ['Both Tailwinds', { sm: wind, sf: wind, tr: 0 }],
  room: ['Trick Room', { sm: none, sf: none, tr: 1 }],
};

/** Who moves first, for every pair, under the condition you pick. */
export default function SpeedNotes({ B, mine, foes, read }) {
  const [pickCase, setCase] = useState('now');
  const at = (w, slot, m) => {
    const b = B[w].find((x) => x.s === slot);
    if (pickCase === 'now' && b) return b;
    // Outside "right now", keep the Mega form but not boosts or paralysis.
    const form = (b || B.bench[w][slot])?.form ?? '';
    return {
      hp: 100,
      b: [0, 0, 0, 0, 0],
      st: '',
      on: 0,
      ko: 0,
      s: slot,
      form: form || (w === 'foe' ? m.p : ''),
    };
  };
  const field =
    pickCase === 'now'
      ? { sm: B.sm, sf: B.sf, tr: B.tr, w: B.w, t: B.t }
      : { ...CASES[pickCase][1], w: B.w, t: B.t };
  const cell = (foe, fs, m, ms) => {
    const p = firstChance(m, foe, read.list[fs].est, {
      ...field,
      me: at('me', ms, m),
      foe: at('foe', fs, foe),
    });
    if (p >= 0.97)
      return (
        <td key={ms} className="w">
          You
        </td>
      );
    if (p <= 0.03)
      return (
        <td key={ms} className="l">
          Them
        </td>
      );
    return (
      <td key={ms} className="e">
        {Math.round(p * 100)}%
      </td>
    );
  };
  const notes = [
    ...new Map(
      read.facts.map((x) => [`${x.me}|${x.foe}|${x.foeFirst}|${describeConditions(x.at, x)}`, x]),
    ).values(),
  ];
  return (
    <Section
      title="Who moves first"
      note="“You” and “Them” are settled. A percentage is your chance of going first, given what they might be running."
    >
      <div className="chips" role="group" aria-label="Condition">
        {Object.entries(CASES).map(([k, [label]]) => (
          <button key={k} type="button" aria-pressed={pickCase === k} onClick={() => setCase(k)}>
            {label}
          </button>
        ))}
      </div>
      <table className="th first" id="first">
        <thead>
          <tr>
            <th className="name">Against</th>
            {mine.map(
              (m, i) =>
                m && (
                  <th key={i}>
                    <span className="wide">{P[m.p].name}</span>
                    <NamedBadge member={m} className="nar" />
                  </th>
                ),
            )}
          </tr>
        </thead>
        <tbody>
          {foes.map(
            (foe, fs) =>
              foe && (
                <tr key={fs}>
                  <th className="name">{formOf(foe, at('foe', fs, foe)).name}</th>
                  {mine.map((m, ms) => m && cell(foe, fs, m, ms))}
                </tr>
              ),
          )}
        </tbody>
      </table>
      <h3 style={{ margin: '22px 0 8px' }}>Seen this battle</h3>
      {notes.length ? (
        <ul className="notes">
          {notes.map((x) => {
            const a = P[mine[x.me].p].name;
            const b = P[foes[x.foe].p].name;
            return (
              <li key={x.id + a + b}>
                <span className={x.foeFirst ? 'foe' : 'me'}>{x.foeFirst ? b : a}</span> moved before{' '}
                {x.foeFirst ? `your ${a}` : b}{' '}
                <span className="dim">
                  {describeConditions(x.at, x)}, turn {x.turn}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="dim">
          Record moves in the order they happen and each one is noted here with its conditions.
        </p>
      )}
    </Section>
  );
}
