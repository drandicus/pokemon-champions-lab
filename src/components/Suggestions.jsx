import { memo, useMemo } from 'react';
import { formOf } from '../lib/pokemon.js';
import { suggest } from '../lib/suggest.js';
import { nm } from '../lib/synergy.js';
import { markEdited } from '../lib/store.js';
import Badge from './Badge.jsx';
import Section from './Section.jsx';
import { TypeTags } from './TypeTag.jsx';

export default memo(function Suggestions({ members, slot, format, edit }) {
  const list = useMemo(() => suggest(members, slot, format), [members, slot, format]);
  const full = members.every(Boolean);
  const add = (x) => {
    edit(
      (d, t) => {
        const free = t.m.indexOf(null);
        const n = free < 0 ? d.slot : free;
        t.m[n] = { ...x.member, i: x.itemTaken ? '' : x.member.i };
        d.slot = n;
        markEdited(d, 'me');
      },
      { undo: true },
    );
    scrollTo({ top: 0 });
  };
  return (
    <Section
      title={full && members[slot] ? `Who could replace ${nm(members[slot])}?` : 'Suggested teammates'}
      note="Scored on the weaknesses they patch, the jobs they fill, combos with your team and current usage."
    >
      <div className="cards" id="sug">
        {list.map((x) => {
          const form = formOf(x.member);
          return (
            <div className="card" key={x.member.p}>
              <Badge form={form} size={48} />
              <div>
                <b style={{ fontSize: 18 }}>{form.name}</b>{' '}
                <span className="row" style={{ gap: 4, display: 'inline-flex' }}>
                  <TypeTags types={form.t} />
                </span>
                <ul>
                  {x.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                  {x.itemTaken && <li>Needs another item; {x.member.i} is taken</li>}
                </ul>
              </div>
              <button type="button" onClick={() => add(x)}>
                {full ? 'Swap in' : 'Add'}
              </button>
            </div>
          );
        })}
      </div>
    </Section>
  );
});
