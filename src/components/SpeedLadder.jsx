import { memo, useState } from 'react';
import { formOf, megaOf, speed } from '../lib/pokemon.js';
import { newActive, topFoes } from '../lib/battle.js';
import { nm } from '../lib/synergy.js';
import Section, { NeedPokemon } from './Section.jsx';

export default memo(function SpeedLadder({ members, format }) {
  const [tailwind, setTailwind] = useState(false);
  const ms = members.filter(Boolean);
  if (!ms.length)
    return (
      <Section title="Speed ladder">
        <NeedPokemon />
      </Section>
    );
  const side = { tw: tailwind };
  const scarf = (m) => (m.i === 'Choice Scarf' ? ' (Scarf)' : '');
  const rows = [
    ...ms.map((m) => ({ me: true, name: formOf(m).name + scarf(m), v: speed(m, null, side) })),
    ...ms.filter(megaOf).map((m) => ({
      me: true,
      name: `${nm(m)} before Mega`,
      v: speed(m, { ...newActive(0), form: m.p }, side),
    })),
    ...topFoes(16, format).map((m) => ({ name: formOf(m).name + scarf(m), v: speed(m) })),
  ].sort((a, b) => b.v - a.v);
  return (
    <Section
      title="Speed ladder"
      note={
        <label>
          <input
            type="checkbox"
            id="ladtw"
            style={{ minHeight: 0 }}
            checked={tailwind}
            onChange={(e) => setTailwind(e.target.checked)}
          />{' '}
          Your side has Tailwind
        </label>
      }
    >
      <div className="lad num" id="ladder">
        {rows.map((r) => [
          <span key={`${r.me}${r.name}n`} className={r.me ? 'm' : ''}>
            {r.name}
          </span>,
          <div
            key={`${r.me}${r.name}b`}
            className={r.me ? 'm' : ''}
            style={{ width: `${(r.v / rows[0].v) * 100}%` }}
          >
            {r.v}
          </div>,
        ])}
      </div>
      <div className="key">
        <span>
          <i style={{ background: 'var(--me)' }} />
          Your team
        </span>
        <span>
          <i style={{ background: 'var(--foe)' }} />
          Common sets on the ladder
        </span>
      </div>
    </Section>
  );
});
