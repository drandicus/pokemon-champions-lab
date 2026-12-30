export default function Section({ title, note, children }) {
  return (
    <section>
      <div className="wrap">
        <header>
          <h2>{title}</h2>
          {typeof note === 'string' ? <p className="dim">{note}</p> : note}
        </header>
        {children}
      </div>
    </section>
  );
}
export const NeedPokemon = () => <p className="dim">Add a Pokémon to see this.</p>;
