// Express server. `npm run dev` adds Vite for instant reloads; `npm start` serves the built app.
const path = require('path');
const express = require('express');

const production = process.argv.includes('--production');
const port = Number(process.env.PORT) || 8000;
const app = express();

// Season data: Pokémon, moves, items, abilities, common sets.
app.use('/data', express.static(path.join(__dirname, 'data')));
app.use('/data', (req, res) => res.status(404).json({ error: 'No such data file' }));

async function start() {
  if (production) {
    app.use(express.static(path.join(__dirname, 'dist')));
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  }
  // Only this computer can open it. Remove '127.0.0.1' to allow other devices on your network.
  const server = app.listen(port, '127.0.0.1');
  server.on('listening', () => console.log(`Champions team lab is running at http://localhost:${port}`));
  server.on('error', (err) => {
    console.error(
      err.code === 'EADDRINUSE'
        ? `Port ${port} is already in use. Close the other program or set PORT to another number.`
        : err,
    );
    process.exit(1);
  });
}

start();
