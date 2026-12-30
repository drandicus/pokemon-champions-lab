import { useDeferredValue, useMemo, useState } from 'react';
import { range } from '../lib/util.js';
import {
  active,
  activeCount,
  beginBattle,
  effects,
  endTurn,
  megaEvolve,
  newBoard,
  switchTo,
  undoMega,
} from '../lib/battle.js';
import { currentTeam } from '../lib/store.js';
import { readFoes } from '../lib/infer.js';
import ActionPanel from './ActionPanel.jsx';
import { ActiveCard, FieldSettings } from './Board.jsx';
import BattleLog from './BattleLog.jsx';
import Damage from './Damage.jsx';
import FieldSpot from './FieldSpot.jsx';
import Scout from './Scout.jsx';
import SpeedNotes from './SpeedNotes.jsx';
import Section from './Section.jsx';

/** The live battle: tap who moved, choose the move, enter the damage. */
export default function Fight({ lab, pick }) {
  const { state, team, edit } = lab;
  const B = state.B;
  const f = team.f;
  const [actor, setActor] = useState(null); // { w, k }
  const [mode, setMode] = useState('move'); // 'move' | 'switch' | 'fix'
  const [useGuess, setUseGuess] = useState(true);

  // Estimates can take a moment, so they follow a beat behind the buttons.
  const log = useDeferredValue(B.log);
  const seen = useDeferredValue(B.seen);
  const read = useMemo(
    () => readFoes({ log, seen }, state.foe, team.m, f, useGuess),
    [log, seen, state.foe, team.m, f, useGuess],
  );
  const lists = { me: team.m, foe: read.list.map((x) => x && x.member) };
  const spots = range(activeCount(f));
  const on = (w) => spots.map((k) => active(B, lists[w], w, k)).filter(Boolean);
  const alive = { me: on('me').filter((x) => x.b.hp > 0), foe: on('foe').filter((x) => x.b.hp > 0) };

  const act = (fn) => edit((d) => fn(d.B, { me: currentTeam(d).m, foe: d.foe }, d), { undo: true });
  const open = (w, k, next) => {
    setMode(next);
    setActor(actor && actor.w === w && actor.k === k && mode === next ? null : { w, k });
  };
  const done = () => {
    setActor(null);
    setMode('move');
  };
  // Back to turn 1 with the same leads. Undo brings the battle back.
  const reset = () => {
    act((bd, l) => beginBattle(bd, l, f, bd.leads));
    done();
    scrollTo(0, 0);
  };
  const moved = (w, k) =>
    B.log.some((e) => e.turn === B.turn && e.kind === 'move' && e.w === w && e.s === B[w][k].s);

  const spot = (w, k) => (
    <FieldSpot
      key={w + k}
      x={active(B, lists[w], w, k)}
      w={w}
      selected={actor?.w === w && actor.k === k}
      mode={mode}
      moved={moved(w, k)}
      onMove={() => open(w, k, 'move')}
      onSwitch={() => open(w, k, 'switch')}
      onFix={() => open(w, k, 'fix')}
      onMega={(form, stone) => act((bd, l) => megaEvolve(bd, l, w, k, form, stone, f))}
      onUndoMega={() => act((bd, l) => undoMega(bd, l, w, k))}
    />
  );
  const chosen = actor && active(B, lists[actor.w], actor.w, actor.k);

  return (
    <>
      <div className="side turnbar">
        <div className="wrap">
          <div className="row">
            <strong className="grow" style={{ fontSize: 24 }}>
              Turn {B.turn}
            </strong>
            <button
              type="button"
              className="go"
              onClick={() => {
                act((bd) => endTurn(bd));
                done();
              }}
            >
              End turn
            </button>
            <button
              type="button"
              onClick={() => {
                lab.undo();
                done();
              }}
              disabled={!lab.canUndo}
            >
              Undo
            </button>
            <button type="button" onClick={reset}>
              Reset battle
            </button>
            <button
              type="button"
              onClick={() => {
                edit(
                  (d) => {
                    const { me, foe } = d.B;
                    d.B = {
                      ...newBoard(),
                      me: me.map((b) => ({ ...newBoard().me[0], s: b.s })),
                      foe: foe.map((b) => ({ ...newBoard().me[0], s: b.s })),
                    };
                  },
                  { undo: true },
                );
                scrollTo(0, 0);
              }}
            >
              Finish battle
            </button>
          </div>
        </div>
      </div>
      <div className="wrap fight">
        <div>
          <div className="arena">
            <div className="bd">{spots.map((k) => spot('foe', k))}</div>
            <div className="fx" aria-label="In effect">
              {effects(B).map((e) => (
                <span key={e.name + (e.w || '')} className={e.w || ''}>
                  {e.w ? `${e.w === 'me' ? 'Your' : 'Their'} ` : ''}
                  {e.name}
                  {e.left > 0 && <b> {e.left}</b>}
                </span>
              ))}
              {!effects(B).length && <span className="none">No weather, terrain or side effects</span>}
            </div>
            <div className="bd">{spots.map((k) => spot('me', k))}</div>
          </div>
          {!chosen && !actor && (
            <p className="hint">
              Tap whoever moved, in the order it happens on screen. That order is how the speeds get worked
              out.
            </p>
          )}
          {chosen && mode === 'move' && (
            <ActionPanel
              key={`${actor.w}${actor.k}${B.log.length}`}
              B={B}
              x={chosen}
              lists={lists}
              known={read.list[chosen.b.s]?.seen}
              f={f}
              act={act}
              onDone={done}
            />
          )}
          {actor && mode === 'fix' && (
            <div className="panel">
              <h3>Correct {actor.w === 'me' ? 'your' : 'their'} Pokémon</h3>
              <ActiveCard {...actor} board={B} members={lists[actor.w]} edit={edit} />
            </div>
          )}
          {actor && mode === 'switch' && (
            <div className="panel">
              <h3>Who comes in?</h3>
              <div className="chips big">
                {lists[actor.w].map((m, i) => {
                  const hp = B.bench[actor.w][i]?.hp ?? 100;
                  if (!m || B[actor.w].slice(0, spots.length).some((b) => b.s === i)) return null;
                  return (
                    <FieldSpot.Choice
                      key={i}
                      m={m}
                      hp={hp}
                      w={actor.w}
                      onClick={() => {
                        act((bd, l) => switchTo(bd, l, actor.w, actor.k, i, f));
                        done();
                      }}
                    />
                  );
                })}
              </div>
            </div>
          )}
          <details className="panel">
            <summary>Change field effects by hand</summary>
            <FieldSettings board={B} format={f} edit={edit} />
          </details>
        </div>
        <Scout
          B={B}
          foes={state.foe}
          read={read}
          mine={team.m}
          f={f}
          act={act}
          pick={pick}
          useGuess={useGuess}
          setUseGuess={setUseGuess}
        />
      </div>
      <SpeedNotes B={B} mine={team.m} foes={state.foe} read={read} />
      <Section
        title="Damage right now"
        note="Solid is the lowest roll, striped the highest. The light line is their HP left. Press a bar for the full calculation."
      >
        <Damage board={B} onField={alive} format={f} />
      </Section>
      <BattleLog B={B} act={act} />
    </>
  );
}
