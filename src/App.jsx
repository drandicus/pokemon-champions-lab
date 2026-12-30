import { useCallback, useEffect, useState } from 'react';
import { useLab, listOf, markEdited } from './lib/store.js';
import { seasonOver } from './lib/battle.js';
import { fresh } from './lib/pokemon.js';
import { META } from './lib/season.js';
import TeamView from './components/TeamView.jsx';
import BattleView from './components/BattleView.jsx';
import DexView from './components/DexView.jsx';
import PickerDialog from './components/PickerDialog.jsx';
import ImportDialog from './components/ImportDialog.jsx';

const VIEWS = { team: 'Team', battle: 'Battle', dex: 'Dex' };
const readView = () => (VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'team');

function useView() {
  const [view, setView] = useState(readView);
  useEffect(() => {
    const go = () => {
      setView(readView());
      scrollTo(0, 0);
    };
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);
  return view;
}

const day = (s, o) =>
  new Date(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', ...o });

export default function App() {
  const lab = useLab();
  const view = useView();
  const [picking, setPicking] = useState(null); // { type: 'pokemon' | 'item' | 'move', w, n, k }
  const [importing, setImporting] = useState(null); // 'me' | 'foe'
  const { state, team, edit } = lab;

  const openSlot = useCallback(
    (w, n) => {
      edit((d) => {
        if (w === 'foe') d.fslot = n;
        else d.slot = n;
      });
      if (!listOf(state, w)[n]) setPicking({ type: 'pokemon', w, n });
    },
    [edit, state],
  );

  const addFromDex = (p) => {
    const free = team.m.indexOf(null);
    if (free >= 0)
      edit(
        (d, t) => {
          t.m[free] = fresh(p, t.f);
          d.slot = free;
          markEdited(d, 'me');
        },
        { undo: true },
      );
    location.hash = 'team';
  };

  const choose = (value) => {
    const { type, w, n, k } = picking;
    edit(
      (d, t) => {
        const l = listOf(d, w);
        if (type === 'pokemon') l[n] = fresh(value, t.f);
        else if (type === 'item') l[n].i = value;
        else l[n].mv[k] = value;
        if (w === 'foe') d.fslot = n;
        else d.slot = n;
        markEdited(d, w);
      },
      { undo: true },
    );
    setPicking(null);
  };

  return (
    <>
      <div className="top">
        <div className="wrap">
          <h1>Champions team lab</h1>
          <nav aria-label="Views">
            {Object.entries(VIEWS).map(([k, label]) => (
              <a key={k} href={`#${k}`} aria-current={view === k ? 'page' : undefined}>
                {label}
              </a>
            ))}
          </nav>
        </div>
      </div>
      {seasonOver() && (
        <div className="wrap" style={{ paddingBlock: 12 }}>
          <b>Regulation {META.reg} has ended.</b> The roster and items here may be out of date. The README
          explains how to refresh them.
        </div>
      )}
      <main>
        {view === 'team' && (
          <TeamView lab={lab} openSlot={openSlot} pick={setPicking} openImport={() => setImporting('me')} />
        )}
        {view === 'battle' && (
          <BattleView
            lab={lab}
            openSlot={openSlot}
            pick={setPicking}
            openImport={() => setImporting('foe')}
          />
        )}
        {view === 'dex' && <DexView onAdd={addFromDex} />}
      </main>
      <footer style={{ background: 'var(--soft)' }}>
        <div className="wrap" style={{ paddingBlock: 24 }}>
          <p className="dim">
            Regulation {META.reg}, valid until {day(META.end, { month: 'long' })}. Roster, stats, moves and
            items: Pokémon Showdown's Champions data, {day(META.showdown + 'T12:00')}. Damage: Smogon
            calculator, {day(META.calc + 'T12:00')}. Usage: Pikalytics, {day(META.usage + 'T12:00')}.
          </p>
          <p className="dim" style={{ marginTop: 8 }}>
            Unofficial fan tool. Not affiliated with Nintendo, Creatures, GAME FREAK or The Pokémon Company.
          </p>
        </div>
      </footer>
      {picking && (
        <PickerDialog
          key={JSON.stringify(picking)}
          target={picking}
          members={listOf(state, picking.w)}
          format={team.f}
          onChoose={choose}
          onClose={() => setPicking(null)}
        />
      )}
      {importing && <ImportDialog who={importing} lab={lab} onClose={() => setImporting(null)} />}
    </>
  );
}
