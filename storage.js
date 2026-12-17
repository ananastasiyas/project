const KEY = 'film-catalog-saved';
export function loadSaved() {
  try { const data = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(data) ? data.filter(x => x && Number.isInteger(x.id) && typeof x.title === 'string') : []; }
  catch { return []; }
}
export function saveFilms(films) {
  try { localStorage.setItem(KEY, JSON.stringify(films)); return true; } catch { return false; }
}
