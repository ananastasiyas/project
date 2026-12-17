import { sampleFilms } from './data.js';

// Учебный API не требует ключа. Отрицательные id принадлежат локальным фильмам.
export async function searchFilms(query = '', signal) {
  const matches = sampleFilms.filter(film =>
    film.title.toLocaleLowerCase('ru').includes(query.toLocaleLowerCase('ru'))
  );
  try {
    const url = new URL('https://api.testingapis.com/api/Movies');
    if (query) url.searchParams.set('q', query);
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error('Ошибка API');
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('Некорректный ответ API');
    const films = data.filter(film => Number.isInteger(film.id) && typeof film.title === 'string').map(film => ({
      id: 1000000 + film.id,
      title: film.title,
      year: String(film.year || '—'),
      genres: Array.isArray(film.genres) ? film.genres : [],
      director: film.director || '',
      rating: film.rating ?? null,
      description: '',
      country: '',
      image: ''
    }));
    return { films: [...matches, ...films], offline: false };
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    return { films: matches, offline: true };
  }
}

export async function loadDirector() {
  return '';
}
