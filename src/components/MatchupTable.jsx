import { P } from '../lib/season.js';
import { nm } from '../lib/synergy.js';
import NamedBadge, { shortName } from './NamedBadge.jsx';

const verdict = (s) => (s > 0.3 ? 'w' : s < -0.3 ? 'l' : 'e');
const percent = (h) => (h ? Math.min(999, Math.round(h.avg)) : 0);
const say = (h) => (h ? `${h.name} ${percent(h)}%` : 'no attack');

/** rows: [{ key, head, cells: [{ duel, mine, theirs }] }] */
export default function MatchupTable({ corner, columns, rows }) {
  return (
    <>
      <table className="th">
        <thead>
          <tr>
            <th className="name">{corner}</th>
            {columns.map((m, i) => (
              <th key={i} title={nm(m)}>
                <span className="wide">{shortName(P[m.p])}</span>
                <NamedBadge member={m} className="nar" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <th className="name">{r.head}</th>
              {r.cells.map(({ duel: d, mine, theirs }, i) => (
                <td
                  key={i}
                  className={verdict(d.s)}
                  title={`${nm(mine)}: ${say(d.x)}. ${nm(theirs)}: ${say(d.y)}. ${d.first ? nm(mine) : nm(theirs)} moves first.`}
                >
                  {percent(d.x)}
                  <br />
                  {percent(d.y)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="key">
        <span>
          <i className="w" />
          You win the exchange
        </span>
        <span>
          <i className="e" />
          Close
        </span>
        <span>
          <i className="l" />
          They win
        </span>
      </div>
    </>
  );
}
