import { useState } from 'react';
import { newBoard } from '../lib/battle.js';
import { setFoes } from '../lib/calculator.js';
import { emptySlots, markEdited } from '../lib/store.js';
import { fromText, toText } from '../lib/showdown.js';
import Dialog from './Dialog.jsx';

export default function ImportDialog({ who, lab, onClose }) {
  const { team, edit } = lab;
  // 'me' your team, 'foe' the opponent in Battle, 'calc' their team in Calc.
  const calc = who === 'calc';
  const foe = who === 'foe' || calc;
  const [text, setText] = useState(foe ? '' : toText(team.m));
  const [message, setMessage] = useState('');

  const load = () => {
    const { members, unknown } = fromText(text, calc ? lab.state.calc.f : team.f);
    if (!members.length) {
      setMessage('No Pokémon from this season were found in that text.');
      return;
    }
    const slots = emptySlots().map((_, i) => members[i] || null);
    edit(
      (d, t) => {
        if (calc) {
          setFoes(d.calc, slots);
          return;
        }
        if (foe) {
          d.foe = slots;
          d.fslot = -1;
          d.B = newBoard();
        } else {
          t.m = slots;
          d.slot = 0;
        }
        markEdited(d, who);
      },
      { undo: true },
    );
    if (unknown.length) setMessage(`Loaded ${members.length}. Not in this season: ${unknown.join(', ')}.`);
    else onClose();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Copied.');
    } catch {
      setMessage('Select the text and copy it by hand.');
    }
  };

  return (
    <Dialog
      title={foe ? "Paste the opponent's team" : 'Import or export this team'}
      onClose={onClose}
      header={
        <p className="dim">
          Uses the Showdown text format. Stat Points go on the EVs line; old 252-style spreads are converted.
        </p>
      }
    >
      <div style={{ padding: '14px 16px', overflow: 'auto' }}>
        <textarea
          id="iox"
          aria-label="Team text"
          spellCheck="false"
          placeholder="Full sets, or just names with a blank line between each"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <p id="iomsg" className="dim" role="status" style={{ minHeight: 22 }}>
          {message}
        </p>
        <div className="row">
          <button type="button" className="go" onClick={load}>
            Load this text
          </button>
          <button type="button" onClick={copy}>
            Copy
          </button>
        </div>
      </div>
    </Dialog>
  );
}
