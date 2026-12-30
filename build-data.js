// Rebuilds the app's data files. Needs checkouts of smogon/pokemon-showdown (npm install && node build) and smogon/damage-calc.
// usage: node build-data.js <pokemon-showdown dir> <damage-calc dir> <usage.json> <out dir>
const fs = require('fs'),
  path = require('path');
const [PS, DC, USE, OUT] = process.argv.slice(2).map((p) => path.resolve(p));
const { Dex } = require(PS + '/dist/sim'),
  { TeamValidator } = require(PS + '/dist/sim/team-validator');
const FORMAT = Dex.formats.all().find((f) => /Champions\] VGC .* Reg /.test(f.name) && !/Bo3/.test(f.name));
const d = Dex.mod('champions'),
  usage = JSON.parse(fs.readFileSync(USE));
const V = TeamValidator.get(FORMAT.id);
const T = (k) => {
  const t = require(PS + '/dist/data/text/' + k);
  return t[Object.keys(t).find((x) => /Text$/.test(x))] || Object.values(t)[0];
};
const tx = { m: T('moves'), a: T('abilities'), i: T('items') };
const desc = (k, id) => {
  const t = tx[k][id] || {};
  return (t.champions || {}).shortDesc || t.shortDesc || (t.champions || {}).desc || t.desc || '';
};
const K = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const id = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
const stone = {},
  items = [];
for (const i of d.items.all()) {
  if (i.isNonstandard) continue;
  const r = { id: i.id, name: i.name, d: desc('i', i.id) };
  if (i.megaStone) {
    r.mega = Object.fromEntries(Object.entries(i.megaStone).map(([a, b]) => [id(a), id(b)]));
    for (const m of Object.values(r.mega)) stone[m] = i.id;
    r.d = r.d || 'Lets the holder Mega Evolve.';
  }
  items.push(r);
}
const out = [],
  used = new Set(),
  abil = new Set(),
  seen = {};
for (const s of d.species.all()) {
  if (s.isNonstandard || s.tier === 'Illegal' || s.isCosmeticForme) continue;
  const mv = [...d.species.getMovePool(s.id)].filter((m) => !d.moves.get(m).isNonstandard).sort();
  const ab = [...new Set(Object.values(s.abilities))];
  const sig = [
    s.num,
    s.types,
    K.map((k) => s.baseStats[k]),
    ab,
    mv,
    s.isMega ? s.id : '',
    s.battleOnly || '',
  ].join('|');
  if (seen[sig]) continue;
  seen[sig] = 1;
  mv.forEach((m) => used.add(m));
  ab.forEach((a) => abil.add(a));
  const r = {
    id: s.id,
    n: s.num,
    name: s.name,
    t: s.types,
    s: K.map((k) => s.baseStats[k]),
    a: ab,
    w: s.weightkg,
  };
  const bo = Array.isArray(s.battleOnly) ? s.battleOnly[0] : s.battleOnly;
  if (s.isMega || bo)
    r.of = s.isMega
      ? Object.entries(items.find((i) => i.id === stone[s.id]).mega).find((e) => e[1] === s.id)[0]
      : id(bo);
  if (s.isMega) r.stone = stone[s.id];
  if (r.of) delete r.m;
  else r.m = mv;
  const u = usage.rows[s.name];
  if (u && !r.of) r.u = u;
  out.push(r);
}
for (let i = out.length; i--;) if (out[i].of && !out.some((o) => o.id === out[i].of)) out.splice(i, 1); // forms of a cosmetic duplicate
const moves = [...used]
  .map((x) => d.moves.get(x))
  .map((m) => ({
    id: m.id,
    name: m.name,
    t: m.type,
    c: m.category[0] === 'S' ? (m.category === 'Special' ? 'S' : '-') : 'P',
    bp: m.basePower,
    acc: m.accuracy === true ? 0 : m.accuracy,
    pr: m.priority,
    tg: m.target,
    d: desc('m', m.id),
  }));
// What a move always does, so logging it in a battle can update the field: bt/bs are stat changes
// [Atk, Def, SpA, SpD, Spe] for the target and the user, st a status, fx a field or side effect.
const five = (b) => b && K.slice(1).map((k) => b[k] || 0);
const plus = (a, b) => (a && b ? a.map((x, i) => x + b[i]) : a || b);
const FX = {
  tailwind: 'tw',
  reflect: 'ref',
  lightscreen: 'ls',
  auroraveil: 'av',
  helpinghand: 'hh',
  stealthrock: 'sr',
  trickroom: 'tr',
  gravity: 'grav',
  raindance: 'Rain',
  sunnyday: 'Sun',
  sandstorm: 'Sand',
  snowscape: 'Snow',
  chillyreception: 'Snow',
  grassyterrain: 'Grassy',
  electricterrain: 'Electric',
  psychicterrain: 'Psychic',
  mistyterrain: 'Misty',
};
for (const r of moves) {
  const m = d.moves.get(r.id);
  const own = ['self', 'adjacentAllyOrSelf', 'allies', 'allyTeam'].includes(m.target);
  const always = (m.secondaries || (m.secondary ? [m.secondary] : [])).filter((x) => x.chance === 100);
  let bt = own ? null : five(m.boosts);
  let bs = plus(
    own ? five(m.boosts) : null,
    plus(five(m.self && m.self.boosts), five(m.selfBoost && m.selfBoost.boosts)),
  );
  for (const x of always) {
    bt = plus(bt, five(x.boosts));
    bs = plus(bs, five(x.self && x.self.boosts));
  }
  if (r.id === 'partingshot') bt = [-1, 0, -1, 0, 0];
  if (bt) r.bt = bt;
  if (bs) r.bs = bs;
  if (m.status) r.st = m.status;
  if (FX[r.id]) r.fx = FX[r.id];
}
const abilities = [...abil].sort().map((n) => ({ name: n, d: desc('a', id(n)) }));
// common sets
globalThis.S0 = null;
(0, eval)(
  fs
    .readFileSync(DC + '/src/js/data/sets/champions.js', 'utf8')
    .replace(/var SETDEX_CHAMPIONS\s*=/, 'globalThis.S0='),
);
const sp = { hp: 0, at: 1, df: 2, sa: 3, sd: 4, sp: 5 },
  sets = [],
  bad = [];
const by = Object.fromEntries(out.map((o) => [o.id, o]));
const ok = (o, x) => {
  const e = {};
  K.forEach((k, i) => (e[k] = x.sp[i]));
  const p = V.validateSet(
    {
      name: o.name,
      species: o.name,
      ability: x.a,
      item: x.i,
      nature: x.nat,
      evs: e,
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: x.mv,
      level: 50,
      gender: '',
    },
    {},
  );
  if (p) bad.push(o.name + ': ' + p[0]);
  return !p;
};
const add = (o, label, f, x) => {
  const r = { p: o.id, label, f, ...x };
  if (sets.some((q) => q.p === r.p && q.f === f && q.i === r.i && q.mv.join() === r.mv.join())) return;
  if (ok(o, r)) sets.push(r);
};
for (const [n, x] of Object.entries(usage.sets)) add(by[id(n)], 'Ladder favorite', 'D', x);
for (const [n, l] of Object.entries(S0)) {
  let o = by[id(n)],
    mega = false;
  if (o && o.of) {
    mega = true;
    o = by[o.of];
  }
  if (!o) continue;
  for (const [lab, x] of Object.entries(l)) {
    const f = /VGC/.test(lab) ? 'D' : /BSS/.test(lab) ? 'S' : 0;
    if (!f) continue;
    const s = [0, 0, 0, 0, 0, 0];
    for (const k in x.sps) s[sp[k]] = x.sps[k];
    add(o, lab.replace(/^(VGC 2026|BSS) Reg M-. ?/, '') || 'Standard', f, {
      a: mega && !o.a.includes(x.ability) ? o.a[0] : x.ability,
      i: x.item,
      nat: x.nature,
      sp: s,
      mv: x.moves,
    });
  }
}
const rnd = JSON.parse(fs.readFileSync(PS + '/data/random-battles/champions/doubles-sets.json'));
for (const o of out) {
  if (o.of) continue;
  const have = (f) => sets.some((s) => s.p === o.id && s.f === f);
  if (!have('D') && !have('S')) {
    const mk = out.filter((m) => m.of === o.id && m.stone).map((m) => m.id),
      src = [o.id, ...mk].find((k) => rnd[k]);
    if (!src) continue;
    const q = rnd[src].sets[0],
      mv = q.movepool.map((n) => d.moves.get(n));
    const st = by[src].s,
      t = by[src].t,
      sc = (m) =>
        m.id === 'protect'
          ? 999
          : m.category === 'Status'
            ? 60
            : ((m.basePower * (t.includes(m.type) ? 1.5 : 1) * (m.category === 'Physical' ? st[1] : st[3])) /
                100) *
              (m.accuracy === true ? 1 : m.accuracy / 100);
    const pick = [],
      ty = new Set();
    for (const m of mv.sort((a, b) => sc(b) - sc(a))) {
      if (pick.length >= 4) break;
      if (m.category !== 'Status' && ty.has(m.type)) continue;
      ty.add(m.category !== 'Status' ? m.type : 'x' + m.id);
      pick.push(m.name);
    }
    for (const m of mv) if (pick.length < 4 && !pick.includes(m.name)) pick.push(m.name);
    const ph = mv.filter((m) => pick.includes(m.name) && m.category === 'Physical').length,
      spc = mv.filter((m) => pick.includes(m.name) && m.category === 'Special').length,
      P = ph >= spc,
      fast = st[5] >= 80,
      bulk = ph + spc < 2;
    const s = bulk
      ? [32, 0, 17, 0, 17, 0]
      : fast
        ? [2, P ? 32 : 0, 0, P ? 0 : 32, 0, 32]
        : [32, P ? 32 : 0, 0, P ? 0 : 32, 2, 0];
    add(o, 'Suggested', 'D', {
      a: q.abilities.find((a) => o.a.includes(a)) || o.a[0],
      i: by[src].stone ? items.find((i) => i.id === by[src].stone).name : bulk ? 'Leftovers' : 'Sitrus Berry',
      nat: bulk ? 'Calm' : fast ? (P ? 'Jolly' : 'Timid') : P ? 'Adamant' : 'Modest',
      sp: s,
      mv: pick,
    });
  }
}
const natures = d.natures.all().map((n) => ({ name: n.name, up: K.indexOf(n.plus), dn: K.indexOf(n.minus) }));
const types = d.types
  .names()
  .filter((t) => t !== 'Stellar')
  .map((t) => ({
    name: t,
    from: Object.fromEntries(
      d.types
        .names()
        .filter((a) => a !== 'Stellar')
        .map((a) => [a, [1, 2, 0.5, 0][d.types.get(t).damageTaken[a]]])
        .filter((e) => e[1] !== 1),
    ),
  }));
const w = (n, a) =>
  fs.writeFileSync(OUT + '/' + n + '.json', '[\n' + a.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n');
w('species', out);
w('moves', moves);
w('items', items);
w('abilities', abilities);
w('sets', sets);
w('natures', natures);
w('types', types);
const git = (p) => require('child_process').execSync('git log -1 --format=%cs', { cwd: p }).toString().trim();
w('meta', [
  {
    reg: FORMAT.name.match(/Reg (\S+)/)[1],
    ...usage.season,
    showdown: git(PS),
    calc: git(DC),
    usage: usage.date,
  },
]);
console.log(
  FORMAT.name,
  out.length,
  out.filter((o) => !o.of).length,
  moves.length,
  items.length,
  abilities.length,
  sets.length,
);
console.log(
  'no set:',
  out
    .filter((o) => !o.of && !sets.some((s) => s.p === o.id))
    .map((o) => o.name)
    .join(),
);
console.log(
  'nodesc',
  [...moves, ...items, ...abilities]
    .filter((x) => !x.d)
    .map((x) => x.name)
    .join(),
);
console.log('dropped', bad.length, bad.join(' | '));
console.log(
  'usage unmatched',
  Object.keys(usage.rows)
    .filter((n) => !by[id(n)])
    .join(),
);
