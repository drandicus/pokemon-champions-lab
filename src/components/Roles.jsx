import { memo } from 'react';
import { M } from '../lib/season.js';
import { formOf } from '../lib/pokemon.js';
import { ROLES, clashes, combos, dm, has, nm } from '../lib/synergy.js';
import Badge from './Badge.jsx';
import Section, { NeedPokemon } from './Section.jsx';

/** Pairs that work together, grouped by who provides the help. */
function teamwork(ms, f) {
  const pairs = ms
    .flatMap((a, i) => ms.slice(i + 1).flatMap((b) => combos(a, b, f)))
    .sort((a, b) => b.w - a.w);
  const groups = new Map();
  for (const c of pairs) {
    const key = `${c.n}|${c.x.p}`;
    if (!groups.has(key)) groups.set(key, { key, name: c.n, giver: c.x, helped: [] });
    groups.get(key).helped.push(`${nm(c.y)} ${c.t}`);
  }
  return [...groups.values()];
}

export default memo(function Roles({ members, format }) {
  const ms = members.filter(Boolean);
  if (!ms.length)
    return (
      <Section title="Jobs and combos">
        <NeedPokemon />
      </Section>
    );
  const kind = (m, c) => dm(m).filter((v) => M[v].c === c).length;
  const physical = ms.filter((m) => kind(m, 'P') > kind(m, 'S')).length;
  const attackers = ms.filter((m) => dm(m).length).length;
  const protect = ms.filter((m) =>
    has(m, 'protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap', 'burningbulwark'),
  ).length;
  const groups = teamwork(ms, format);
  const problems = clashes(ms, format);

  return (
    <Section
      title="Jobs and combos"
      note={`${physical} physical and ${attackers - physical} special attackers. ${protect} carry Protect or a variant.`}
    >
      <div className="role" id="roles">
        {ROLES[format].map(([name, why, test]) => {
          const who = ms.map((m) => [nm(m), test(m)]).filter((x) => x[1]);
          return (
            <div key={name} className={who.length ? '' : 'no'}>
              <b>{name}</b>
              {who.length ? (
                who.map(([n, v], i) => (
                  <span key={n}>
                    {i > 0 && ', '}
                    {n} <span className="dim">({v})</span>
                  </span>
                ))
              ) : (
                <>
                  Nobody yet. <span className="dim">{why}.</span>
                </>
              )}
            </div>
          );
        })}
      </div>
      {groups.length > 0 && (
        <div className="combo">
          <h3>Working together</h3>
          <div className="cards" style={{ marginTop: 10 }}>
            {groups.map((g) => (
              <div className="card" key={g.key}>
                <Badge form={formOf(g.giver)} size={40} />
                <div>
                  <b>
                    {g.name} from {nm(g.giver)}
                  </b>
                  <ul>
                    {g.helped.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {problems.length > 0 && (
        <div className="combo">
          <h3>Getting in each other's way</h3>
          <ul>
            {problems.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
});
