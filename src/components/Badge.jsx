import { IC, TC } from '../lib/typeStyle.js';

function Symbol({ type, at, size }) {
  return (
    <g
      transform={`translate(${at} ${at}) scale(${size / 24})`}
      fill="currentColor"
      color="#fff"
      dangerouslySetInnerHTML={{ __html: IC[type] }}
    />
  );
}

/** Round badge with the Pokémon's type symbols. A gold ring marks a Mega form. */
export default function Badge({ form, size = 54 }) {
  const [a, b] = form.t;
  const mega = /Mega/.test(form.name);
  return (
    <svg className="tok" style={{ '--s': `${size}px` }} viewBox="0 0 54 54" aria-hidden="true">
      <circle cx="27" cy="27" r={mega ? 23 : 26} fill={TC[a]} />
      {b ? (
        <>
          <path
            d={mega ? 'M43.26 10.74A23 23 0 0 1 10.74 43.26Z' : 'M45.4 8.6A26 26 0 0 1 8.6 45.4Z'}
            fill={TC[b]}
          />
          <Symbol type={a} at={mega ? 9.5 : 8} size={20} />
          <Symbol type={b} at={mega ? 25 : 26} size={20} />
        </>
      ) : (
        <Symbol type={a} at={12} size={30} />
      )}
      {mega && <circle cx="27" cy="27" r="25.4" fill="none" stroke="#ffe08a" strokeWidth="2.6" />}
    </svg>
  );
}
