import { memo, useMemo } from 'react';
import { P } from '../lib/season.js';
import { sum } from '../lib/util.js';
import { duel, formOf } from '../lib/pokemon.js';
import { topFoes } from '../lib/battle.js';
import MatchupTable from './MatchupTable.jsx';
import Section, { NeedPokemon } from './Section.jsx';

export default memo(function Threats({ members, format }) {
  const ms = useMemo(() => members.filter(Boolean), [members]);
  const rows = useMemo(
    () =>
      (ms.length ? topFoes(20, format) : []).map((t) => {
        const cells = ms.map((m) => ({ duel: duel(m, t, format), mine: m, theirs: t }));
        return {
          key: t.p,
          name: formOf(t).name,
          head: (
            <>
              {formOf(t).name}{' '}
              <span className="dim" style={{ fontWeight: 400 }}>
                {P[t.p].u}%
              </span>
            </>
          ),
          cells,
          wins: cells.filter((c) => c.duel.s > 0.3).length,
          total: sum(cells.map((c) => c.duel.s)),
        };
      }),
    [ms, format],
  );
  const hard = rows
    .filter((r) => r.wins <= 1)
    .sort((a, b) => a.total - b.total)
    .slice(0, 4);
  if (!ms.length)
    return (
      <Section title="How you fare against the field">
        <NeedPokemon />
      </Section>
    );
  return (
    <Section
      title="How you fare against the field"
      note={`The 20 most used Pokémon on the ranked doubles ladder, with ${format === 'D' ? 'common sets' : 'singles sets where known'}. Top number: your best hit. Bottom: theirs.`}
    >
      <div id="threats">
        <p style={{ marginBottom: 14 }}>
          {hard.length ? (
            <>
              Hardest for you: <b>{hard.map((r) => r.name).join(', ')}</b>. At most one of your Pokémon beats
              each of them alone.
            </>
          ) : (
            'You have at least two answers to every one of these.'
          )}
        </p>
        <MatchupTable corner="Threat" columns={ms} rows={rows} />
      </div>
    </Section>
  );
});
