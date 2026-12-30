import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { loadSeason } from './lib/season.js';
import './styles.css';

const root = createRoot(document.getElementById('root'));
root.render(
  <p className="wrap" style={{ paddingBlock: 28 }}>
    Loading the season's Pokémon, moves and items…
  </p>,
);

loadSeason()
  .then(() =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  )
  .catch((err) => {
    console.error(err);
    root.render(
      <p className="wrap" style={{ paddingBlock: 28 }}>
        The season data did not load. Check that the server is running, then reload the page.
      </p>,
    );
  });
