import { useDeferredValue } from 'react';
import { newBoard } from '../lib/battle.js';
import { fresh } from '../lib/pokemon.js';
import { P } from '../lib/season.js';
import { emptySlots, markEdited } from '../lib/store.js';
import TeamStrip from './TeamStrip.jsx';
import MemberEditor from './MemberEditor.jsx';
import QuickAdd from './QuickAdd.jsx';
import Preview from './Preview.jsx';
import Leads from './Leads.jsx';
import Fight from './Fight.jsx';

export default function BattleView({ lab, openSlot, pick, openImport }) {
  const { state, team, edit } = lab;
  const mine = useDeferredValue(team.m);
  const foes = useDeferredValue(state.foe);
  if (state.B.step === 'fight') return <Fight lab={lab} pick={pick} />;

  const setLeads = (slots) => {
    edit(
      (d) => {
        d.B.me[0].s = slots[0];
        if (slots.length > 1) d.B.me[1].s = slots[1];
      },
      { undo: true },
    );
    document.getElementById('leads').scrollIntoView();
  };
  const clear = () => {
    edit(
      (d) => {
        d.foe = emptySlots();
        d.fslot = -1;
        d.foeSample = 0;
        d.B = newBoard();
      },
      { undo: true },
    );
    setTimeout(() => document.getElementById('quick')?.focus());
  };
  const addFoes = (ids) =>
    edit(
      (d) => {
        if (d.foeSample) {
          d.foe = emptySlots();
          d.B = newBoard();
          d.fslot = -1;
        }
        for (const p of ids) {
          const free = d.foe.indexOf(null);
          if (free >= 0 && !d.foe.some((m) => m && P[m.p].n === P[p].n)) d.foe[free] = fresh(p, team.f);
        }
        markEdited(d, 'foe');
      },
      { undo: true },
    );
  return (
    <>
      <div className="side foe">
        <div className="wrap">
          <div className="row">
            <strong className="grow" style={{ fontSize: 21 }}>
              Opponent's team
            </strong>
            <button type="button" onClick={openImport}>
              Paste a team
            </button>
            <button type="button" onClick={lab.undo} disabled={!lab.canUndo}>
              Undo
            </button>
            <button type="button" onClick={clear}>
              Clear
            </button>
          </div>
          <QuickAdd
            foes={state.foeSample ? [] : state.foe}
            onAdd={addFoes}
            full="All six are in. Tap one to change its set, or start the battle below."
          />
          <TeamStrip
            members={state.foe}
            selected={state.fslot}
            onSelect={(n) =>
              n === state.fslot && state.foe[n]
                ? edit((d) => {
                    d.fslot = -1;
                  })
                : openSlot('foe', n)
            }
          />
          <p style={{ marginTop: 10, fontSize: 15 }}>
            {state.foeSample ? 'Sample opponent; the first Pokémon you add replaces it. ' : ''}You are using{' '}
            {team.name || 'Untitled team'}.
          </p>
        </div>
      </div>
      {state.foe[state.fslot] && (
        <div className="wrap" style={{ paddingBlock: '22px 30px' }}>
          <MemberEditor
            w="foe"
            n={state.fslot}
            member={state.foe[state.fslot]}
            format={team.f}
            edit={edit}
            pick={pick}
          />
        </div>
      )}
      <Preview mine={mine} foes={foes} format={team.f} onLead={setLeads} />
      <Leads board={state.B} mine={team.m} foes={state.foe} format={team.f} edit={edit} />
    </>
  );
}
