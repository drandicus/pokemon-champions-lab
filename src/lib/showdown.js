// Reads and writes teams in the Pokémon Showdown text format.
import { P, M, I } from './season.js';
import { SN, id, sum } from './util.js';
import { fix, fresh } from './pokemon.js';

export const toText = (members) =>
  members
    .filter(Boolean)
    .map((m) =>
      [
        P[m.p].name + (m.i ? ` @ ${m.i}` : ''),
        `Ability: ${m.a}`,
        'Level: 50',
        sum(m.sp)
          ? 'EVs: ' +
            m.sp
              .map((v, i) => (v ? `${v} ${SN[i]}` : ''))
              .filter(Boolean)
              .join(' / ')
          : '',
        `${m.nat} Nature`,
        ...m.mv.filter(Boolean).map((v) => `- ${M[v].name}`),
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n\n');

/** "Venusaur-Mega" -> Venusaur plus its stone; "Vivillon-Fancy" -> Vivillon. */
function resolve(name) {
  const parts = name.split('-');
  while (parts.length) {
    const p = P[id(parts.join('-'))];
    if (p) return p.of ? { p: p.of, stone: p.stone } : { p: p.id };
    parts.pop();
  }
  return null;
}

function readPoints(text) {
  const v = [0, 0, 0, 0, 0, 0];
  for (const part of text.split('/')) {
    const y = part.trim().match(/(\d+)\s*(\w+)/);
    const i = y ? SN.findIndex((s) => s.toLowerCase() === y[2].toLowerCase()) : -1;
    if (i >= 0) v[i] = Number(y[1]);
  }
  // Old spreads such as 252 / 252 / 4 become Stat Points.
  const old = Math.max(...v) > 32 || sum(v) > 66;
  return old ? v.map((e) => Math.min(32, e ? Math.floor((e + 4) / 8) : 0)) : v;
}

export function fromText(text, f) {
  const members = [];
  const unknown = [];
  for (const block of text.replace(/\r/g, '').split(/\n\s*\n/)) {
    const lines = block
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('==='));
    if (!lines.length) continue;
    let [head, item] = lines[0].split(/\s+@\s+/);
    head = head.replace(/\s*\((M|F)\)\s*$/, '');
    const inside = head.match(/\(([^()]+)\)\s*$/);
    const r = (inside && resolve(inside[1])) || resolve(head);
    if (!r) {
      unknown.push(head);
      continue;
    }
    const nameOnly = lines.length === 1 && !item;
    const m = nameOnly
      ? { ...fresh(r.p, f) }
      : { p: r.p, a: '', i: item || '', nat: 'Serious', sp: [0, 0, 0, 0, 0, 0], mv: [] };
    if (r.stone && (!m.i || nameOnly)) m.i = I[r.stone].name;
    for (const l of lines.slice(1)) {
      let z;
      if ((z = l.match(/^Ability:\s*(.+)/i))) m.a = z[1].trim();
      else if ((z = l.match(/^(?:EVs|SPs?|Stat Points):\s*(.+)/i))) m.sp = readPoints(z[1]);
      else if ((z = l.match(/^(\w+)\s+Nature/i))) m.nat = z[1][0].toUpperCase() + z[1].slice(1).toLowerCase();
      else if ((z = l.match(/^[-–]\s*(.+)/))) m.mv.push(z[1]);
    }
    const member = fix(m);
    if (member) members.push(member);
    if (members.length === 6) break;
  }
  return { members, unknown };
}
