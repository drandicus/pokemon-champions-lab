import { P } from '../lib/season.js';
import { formOf } from '../lib/pokemon.js';
import { activeCount, beginBattle, newActive } from '../lib/battle.js';
import { currentTeam } from '../lib/store.js';
import Badge from './Badge.jsx';
import Section from './Section.jsx';

/** Pick who starts on each side, then begin turn 1. */
export default function Leads({ board, mine, foes, format, edit }) {
  const n = activeCount(format);
  const ready = mine.some(Boolean) && foes.some(Boolean);
  const chosen = (w) => board[w].slice(0, n).map((b) => b.s);
  // Tapping a new one replaces whichever was picked first.
  const choose = (w, i) =>
    edit(
      (d) => {
        if (chosen(w).includes(i)) return;
        const a = d.B[w];
        if (n === 1) {
          if (a[1].s === i) a[1] = newActive(a[0].s);
          a[0] = newActive(i);
        } else d.B[w] = [newActive(a[1].s), newActive(i)];
      },
      { undo: true },
    );
  const start = () => {
    edit((d) => beginBattle(d.B, { me: currentTeam(d).m, foe: d.foe }, format), { undo: true });
    scrollTo(0, 0);
  };
  const group = (w, title, members) => (
    <div>
      <h3>{title}</h3>
      <div className="chips big">
        {members.map(
          (m, i) =>
            m && (
              <button
                key={i}
                type="button"
                aria-pressed={chosen(w).includes(i)}
                className={w}
                onClick={() => choose(w, i)}
              >
                <Badge form={formOf(m, null, true)} size={34} />
                {P[m.p].name}
              </button>
            ),
        )}
      </div>
    </div>
  );
  return (
    <Section
      title="Start the battle"
      note={
        n === 2 ? 'Tap the two Pokémon that lead on each side.' : 'Tap the Pokémon that leads on each side.'
      }
    >
      <div id="leads" className="bd">
        {group('me', 'You lead with', mine)}
        {group('foe', 'They lead with', foes)}
      </div>
      <button
        type="button"
        className="go"
        id="start"
        style={{ marginTop: 20, minWidth: 200 }}
        disabled={!ready}
        onClick={start}
      >
        Start turn 1
      </button>
      {!ready && <span className="dim"> Add at least one Pokémon on each side.</span>}
    </Section>
  );
}
