# Champions team lab

A Pokémon Champions team builder and battle helper. React front end, served by Node.js and Express.

## Run it

Needs [Node.js](https://nodejs.org) 20.19 or newer, or 22.12 or newer.

    npm install
    npm run dev

Open http://localhost:8000. Changes to files in `src` appear right away. After changing `server.js`, stop it with Ctrl+C and start it again.

To run the finished version instead:

    npm run build
    npm start

Another port: `PORT=3000 npm run dev` (PowerShell: `$env:PORT=3000; npm run dev`). Saved teams belong to one address, so a different port starts empty.

## How it is built

- **Express** (`server.js`) serves the app and the files in `data`. It stores nothing.
- **React** draws the page. **Vite** compiles it, and runs inside Express during development.
- **Immer** lets `edit()` change state directly while React still sees a new copy.
- Teams are kept in the browser's local storage. Use Import or export to move them between browsers.

## What is where

| Path | What it holds |
|---|---|
| `src/App.jsx` | Page frame, the four views, the pickers |
| `src/components` | One file per part of the page |
| `src/styles.css` | All styles. Theme colors are the `--` variables in `:root` at the top |
| `src/lib/store.js` | State, saving and undo |
| `src/lib/pokemon.js` | Stats, forms, damage, one-on-one matchups (`duel`), type chart |
| `src/lib/synergy.js` | Team jobs (`ROLES`), combo rules (`COMBO`), legality checks |
| `src/lib/suggest.js` | Scoring for suggested teammates |
| `src/lib/battle.js` | Who to bring, field effects, recording moves, switches and turns |
| `src/lib/infer.js` | Works out an opponent's likely stats, item and Speed from recorded results |
| `src/lib/calculator.js` | The Calc tab's two Pokémon, field and results |
| `src/lib/bulk.js` | Works back from damage dealt to the target's possible Stat Points |
| `src/lib/search.js` | Finding Pokémon by a few letters, with typos allowed |
| `src/lib/showdown.js` | Import and export text |
| `src/lib/typeStyle.js` | Type colors (`TC`) and symbols (`IC`, 24x24 SVG) |
| `src/vendor/calc.js` | Smogon's damage calculator, minified. Don't edit by hand |
| `data` | The season's Pokémon, moves, items, abilities, sets and dates |

The functions in `src/lib` other than `store.js` don't use React.

## Refresh the season data

    git clone --depth 1 https://github.com/smogon/pokemon-showdown
    git clone --depth 1 https://github.com/smogon/damage-calc
    cd pokemon-showdown && npm install && node build && cd ..
    npm run refresh-data

First update the season dates, usage numbers and hand-entered sets in `usage.json`. To rebuild `calc.js`, create `damage-calc/calc/src/entry-lab.ts` containing:

    export {calculate,Pokemon,Move,Field,Side} from './adaptable'; export {Generations} from './data';

then run:

    npx esbuild damage-calc/calc/src/entry-lab.ts --bundle --format=esm --target=es2020 --minify --outfile=src/vendor/calc.js

## Credits

Pokémon Showdown (MIT), Smogon damage calculator (MIT). Usage figures from Pikalytics.
Unofficial fan tool, not affiliated with Nintendo, Creatures, GAME FREAK or The Pokémon Company.
