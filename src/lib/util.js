export const SN = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];
export const SK = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
export const STAT_NAMES = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'];
/** "Mr. Mime" -> "mrmime" */
export const id = (s) =>
  String(s || '')
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
export const sum = (a) => a.reduce((x, y) => x + y, 0);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const range = (n) => [...Array(n).keys()];
