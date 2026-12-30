import { memo, useMemo } from 'react';
import { P } from '../lib/season.js';
import { formOf } from '../lib/pokemon.js';
import { plan } from '../lib/battle.js';
import { nm } from '../lib/synergy.js';
import Badge from './Badge.jsx';
import MatchupTable from './MatchupTable.jsx';
import Section from './Section.jsx';

export default memo(function Preview({ mine, foes, format, onLead }) {
  const ms = useMemo(() => mine.filter(Boolean), [mine]);
  const fs = useMemo(() => foes.filter(Boolean), [foes]);
  const ready = ms.length > 0 && fs.length > 0;
  const p = useMemo(() => (ready ? plan(ms, fs, format) : null), [ready, ms, fs, format]);
  return (
    <Section
      title={`Which ${format === 'D' ? 4 : 3} to bring`}
      note="Each cell: your best hit on them, then their best hit on you, as average percent of HP. Color shows who wins the one-on-one."
    >
      {!ready && <p className="dim">Add at least one Pokémon on each side.</p>}
      {ready && (
        <div id="match">
          <MatchupTable
            corner="Yours"
            columns={fs}
            rows={ms.map((m, i) => ({
              key: m.p,
              head: formOf(m).name,
              cells: fs.map((t, j) => ({ duel: p.grid[i][j], mine: m, theirs: t })),
            }))}
          />
        </div>
      )}
      {ready && p.group && (
        <div id="bring">
          <h3 style={{ margin: '26px 0 10px' }}>Suggested picks</h3>
          <div className="cards">
            {p.group.map((i) => {
              const beats = p.beats(i);
              return (
                <div className="card" key={i}>
                  <Badge form={formOf(ms[i])} size={48} />
                  <div>
                    <b style={{ fontSize: 18 }}>{nm(ms[i])}</b>{' '}
                    <span className="dim">{p.lead.includes(i) ? 'Lead' : 'Back'}</span>
                    <div style={{ fontSize: 15 }}>
                      {beats.length
                        ? `Beats ${beats.map((t) => P[t.p].name).join(', ')}`
                        : 'Here for support'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {p.unanswered.length > 0 && (
            <p style={{ marginTop: 14 }}>
              Nobody in this group beats <b>{p.unanswered.map((t) => P[t.p].name).join(', ')}</b> alone. Plan
              to double up on {p.unanswered.length > 1 ? 'them' : 'it'}.
            </p>
          )}
          <div className="row" style={{ marginTop: 14 }}>
            <button
              type="button"
              className="go"
              onClick={() => onLead(p.lead.map((i) => mine.indexOf(ms[i])))}
            >
              Use this lead
            </button>
          </div>
        </div>
      )}
    </Section>
  );
});
