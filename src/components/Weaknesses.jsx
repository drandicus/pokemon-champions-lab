import { memo } from 'react';
import { TYPES } from '../lib/season.js';
import { eff, mtype, takes } from '../lib/pokemon.js';
import { dm, nm } from '../lib/synergy.js';
import Section, { NeedPokemon } from './Section.jsx';
import { TypeTag, TypeTags } from './TypeTag.jsx';
import NamedBadge from './NamedBadge.jsx';

const shade = (x) => (x === 0 ? 'x0' : x >= 4 ? 'x4' : x > 1 ? 'x2' : x < 1 ? 'xh' : 'x1');
const FRACTION = { 0: '0', 0.125: '⅛', 0.25: '¼', 0.5: '½', 1: '·' };
const label = (x) => FRACTION[x] ?? `${Number(x.toFixed(2))}×`;

export default memo(function Weaknesses({ members }) {
  const ms = members.filter(Boolean);
  const rows = TYPES.map((type) => {
    const values = ms.map((m) => takes(type, m));
    const weak = values.filter((x) => x > 1).length;
    const resist = values.filter((x) => x < 1).length;
    return {
      type,
      values,
      weak,
      resist,
      hits: ms.filter((m) => dm(m).some((v) => eff(mtype(v, m), [type]) > 1)).length,
    };
  });
  const exposed = rows.filter((r) => r.weak - r.resist >= 2).map((r) => r.type);
  const uncovered = rows.filter((r) => !r.hits).map((r) => r.type);

  const table = (part) => (
    <table>
      <thead>
        <tr>
          <th className="name">Attack</th>
          {ms.map((m, i) => (
            <th key={i} title={nm(m)}>
              <NamedBadge member={m} />
            </th>
          ))}
          <th title="How many are weak / how many resist">Weak/ resist</th>
          <th title="How many of your Pokémon hit this type for super-effective damage">You hit</th>
        </tr>
      </thead>
      <tbody>
        {part.map((r) => (
          <tr key={r.type}>
            <th className="name">
              <TypeTag type={r.type} />
            </th>
            {r.values.map((x, i) => (
              <td key={i} className={shade(x)}>
                {label(x)}
              </td>
            ))}
            <td
              className={r.weak - r.resist >= 2 ? 'x4' : r.weak - r.resist === 1 ? 'x2' : 'x1'}
              title={`${r.weak} weak, ${r.resist} resist`}
            >
              {r.weak}/{r.resist}
            </td>
            <td className={r.hits ? 'xh' : 'x2'}>{r.hits}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <Section
      title="What hits your team hard"
      note="Each cell is the damage multiplier your Pokémon takes, counting its ability. Mega forms are used when the stone is held."
    >
      {!ms.length ? (
        <NeedPokemon />
      ) : (
        <div id="weak">
          <p style={{ marginBottom: 14 }}>
            {exposed.length ? (
              <>
                Watch for <TypeTags types={exposed} /> attacks: more of your team is weak than resists.
              </>
            ) : (
              'No single attack type overwhelms this team.'
            )}{' '}
            {uncovered.length ? (
              <>
                You have no super-effective move against <TypeTags types={uncovered} />.
              </>
            ) : (
              'You have super-effective moves against every type.'
            )}
          </p>
          <div className="wk">
            {table(rows.slice(0, 9))}
            {table(rows.slice(9))}
          </div>
          <div className="key">
            <span>
              <i className="x4" />
              4× or team-wide problem
            </span>
            <span>
              <i className="x2" />
              Weak
            </span>
            <span>
              <i className="xh" />
              Resists
            </span>
            <span>
              <i className="x0" />
              Immune
            </span>
          </div>
        </div>
      )}
    </Section>
  );
});
