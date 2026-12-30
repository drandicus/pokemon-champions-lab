// Finding Pokémon by a few typed letters.
import { P } from './season.js';
import { id } from './util.js';

/** True when a and b differ by one typo: a wrong, missing, extra or swapped letter. */
function oneTypo(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1))
    return true;
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}

/** 4 exact, 3 starts with, 2 contains, 1 one typo, 0 no match. */
export function nameRank(p, q) {
  const n = id(p.name);
  if (n === q) return 4;
  if (n.startsWith(q)) return 3;
  if (n.includes(q)) return 2;
  if (q.length >= 4 && [0, 1, -1].some((d) => oneTypo(q, n.slice(0, q.length + d)))) return 1;
  return 0;
}

/** Best matches first; the most used Pokémon first when nothing is typed. */
export function findPokemon(text, exclude = () => false) {
  const q = id(text);
  const rank = (p) => (q ? nameRank(p, q) : 1);
  return Object.values(P)
    .filter((p) => !p.of && !exclude(p) && rank(p) > 0)
    .sort((a, b) => rank(b) - rank(a) || (b.u || 0) - (a.u || 0) || a.name.localeCompare(b.name));
}
