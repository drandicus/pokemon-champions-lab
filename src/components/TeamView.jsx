import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { META } from '../lib/season.js';
import { uid } from '../lib/util.js';
import { issues } from '../lib/synergy.js';
import { markEdited, newTeam } from '../lib/store.js';
import TeamStrip from './TeamStrip.jsx';
import MemberEditor from './MemberEditor.jsx';
import Weaknesses from './Weaknesses.jsx';
import Roles from './Roles.jsx';
import Suggestions from './Suggestions.jsx';
import Threats from './Threats.jsx';
import SpeedLadder from './SpeedLadder.jsx';

export default function TeamView({ lab, openSlot, pick, openImport }) {
  const { state, team, edit, undo, canUndo, saved } = lab;
  // The analysis below may lag a moment behind, so dragging a slider stays smooth.
  const members = useDeferredValue(team.m);
  const format = useDeferredValue(team.f);
  const nameBox = useRef(null);
  const [focusName, setFocusName] = useState(false);
  useEffect(() => {
    if (focusName) {
      nameBox.current.select();
      setFocusName(false);
    }
  }, [focusName]);

  const problems = issues(team.m);
  const addTeam = () => {
    const t = newTeam(`Team ${state.teams.length + 1}`, team.f);
    edit(
      (d) => {
        d.teams.push(t);
        d.cur = t.id;
        d.slot = 0;
      },
      { undo: true },
    );
    setFocusName(true);
  };
  const copyTeam = () => {
    const newId = uid();
    edit(
      (d) => {
        const { sample, ...t } = JSON.parse(JSON.stringify(team));
        d.teams.push({ ...t, id: newId, name: `${t.name} copy` });
        d.cur = newId;
      },
      { undo: true },
    );
  };
  const deleteTeam = () => {
    const spare = newTeam('Team 1');
    edit(
      (d) => {
        d.teams = d.teams.filter((t) => t.id !== d.cur);
        if (!d.teams.length) d.teams = [spare];
        d.cur = d.teams[0].id;
        d.slot = 0;
      },
      { undo: true },
    );
  };

  return (
    <>
      <div className="side me">
        <div className="wrap">
          <div className="row">
            <select
              id="teamsel"
              aria-label="Choose a team"
              value={team.id}
              onChange={(e) =>
                edit((d) => {
                  d.cur = e.target.value;
                  d.slot = 0;
                })
              }
            >
              {state.teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name || 'Untitled team'}
                </option>
              ))}
            </select>
            <input
              id="tname"
              ref={nameBox}
              className="grow"
              aria-label="Team name"
              maxLength={60}
              placeholder="Untitled team"
              value={team.name}
              onChange={(e) =>
                edit(
                  (d, t) => {
                    t.name = e.target.value;
                    markEdited(d, 'me');
                  },
                  { undo: `name-${team.id}` },
                )
              }
            />
            <select
              id="fmt"
              aria-label="Battle format"
              value={team.f}
              onChange={(e) =>
                edit(
                  (d, t) => {
                    t.f = e.target.value;
                    markEdited(d, 'me');
                  },
                  { undo: true },
                )
              }
            >
              <option value="D">Doubles, pick 4</option>
              <option value="S">Singles, pick 3</option>
            </select>
          </div>
          <TeamStrip members={team.m} selected={state.slot} onSelect={(n) => openSlot('me', n)} />
          <div className="row" style={{ margin: '14px 0 0' }}>
            <button type="button" onClick={addTeam}>
              New team
            </button>
            <button type="button" onClick={copyTeam}>
              Duplicate
            </button>
            <button type="button" onClick={openImport}>
              Import or export
            </button>
            <button type="button" onClick={undo} disabled={!canUndo}>
              Undo
            </button>
            <button type="button" onClick={deleteTeam}>
              Delete team
            </button>
            <span style={{ fontSize: 14 }}>
              {saved
                ? 'Saved in this browser'
                : 'Could not save in this browser. Export your team to keep it.'}
            </span>
          </div>
          <p id="issues" style={{ marginTop: 10, fontSize: 15 }}>
            {team.sample ? 'Sample team; edit it or start your own. ' : ''}
            {problems.length ? problems.join(' ') : `Legal for Regulation ${META.reg}.`}
          </p>
        </div>
      </div>
      <div className="wrap" style={{ paddingBlock: '26px 36px' }}>
        <MemberEditor
          w="me"
          n={state.slot}
          member={team.m[state.slot]}
          format={team.f}
          edit={edit}
          pick={pick}
        />
      </div>
      <Weaknesses members={members} />
      <Roles members={members} format={format} />
      <Suggestions members={members} slot={state.slot} format={format} edit={edit} />
      <Threats members={members} format={format} />
      <SpeedLadder members={members} format={format} />
    </>
  );
}
