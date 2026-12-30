import { M, P } from '../lib/season.js';
import Section from './Section.jsx';

const name = (e) => (P[e.form] || P[e.p])?.name;
function result(h) {
  if (h.left == null) return P[h.p].name;
  if (h.left <= 0) return `${P[h.p].name} fainted`;
  const amount = h.lost != null ? `${h.lost} HP` : `${Math.round(h.from - h.left)}%`;
  return `${amount} to ${P[h.p].name}`;
}
function text(e) {
  if (e.kind === 'switch')
    return `came in${e.out ? ` for ${P[e.out].name}` : ''}${e.note ? `. ${e.note}` : ''}`;
  if (e.kind === 'mega') return 'Mega Evolved';
  const move = e.mv ? M[e.mv].name : 'an unknown move';
  if (e.failed) return `used ${move}, but it missed or was blocked`;
  return `used ${move}${e.hits.length ? `: ${e.hits.map(result).join(', ')}` : ''}${e.crit ? ' (critical hit)' : ''}`;
}

/** Everything recorded, latest turn first. */
export default function BattleLog({ B, act }) {
  const turns = [...new Set(B.log.map((e) => e.turn))].reverse();
  return (
    <Section
      title="Battle log"
      note="Removing an entry takes it out of the estimates. It does not change HP or the field; use Undo for that."
    >
      {!turns.length && <p className="dim">Nothing recorded yet.</p>}
      {turns.map((t) => (
        <div key={t} className="turn">
          <h3>Turn {t}</h3>
          <ol>
            {B.log
              .filter((e) => e.turn === t)
              .map((e) =>
                e.kind === 'end' ? (
                  e.over.length > 0 && (
                    <li key={e.id} className="dim">
                      {e.over.join(', ')} ended
                    </li>
                  )
                ) : (
                  <li key={e.id}>
                    <span>
                      <span className={e.w}>
                        {e.w === 'foe' ? '' : 'Your '}
                        {e.kind === 'mega' ? P[e.p].name : name(e)}
                      </span>{' '}
                      {text(e)}
                    </span>
                    {e.kind === 'move' && (
                      <button
                        type="button"
                        aria-label={`Remove: ${name(e)} ${text(e)}`}
                        onClick={() =>
                          act((bd) => {
                            bd.log = bd.log.filter((y) => y.id !== e.id);
                          })
                        }
                      >
                        Remove
                      </button>
                    )}
                  </li>
                ),
              )}
          </ol>
        </div>
      ))}
    </Section>
  );
}
