import { P } from '../lib/season.js';
import { formOf } from '../lib/pokemon.js';
import Badge from './Badge.jsx';

export const shortName = (p) =>
  p.name
    .replace('-Mega', '')
    .replace('-Alola', '-A')
    .replace('-Hisui', '-H')
    .replace('-Galar', '-G')
    .replace('-Eternal', '');
/** Small badge with the name written upwards beneath it, for narrow table columns. */
export default function NamedBadge({ member, className = '' }) {
  return (
    <span className={`${className} vn`}>
      <Badge form={formOf(member, null, true)} size={30} />
      <span>{shortName(P[member.p])}</span>
    </span>
  );
}
