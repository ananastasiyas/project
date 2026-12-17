import { searchFilms, loadDirector } from './api.js';
import { loadSaved, saveFilms } from './storage.js';
import { renderFilms } from './ui.js';
import { sampleFilms } from './data.js';

const form = document.querySelector('#search');
const query = document.querySelector('#query');
const status = document.querySelector('#status');
const sort = document.querySelector('#sort');
const buttons = {
  results: document.querySelector('#results'),
  wanted: document.querySelector('#wanted'),
  watched: document.querySelector('#watched')
};
const heading = document.querySelector('#heading');
const genreFilter = document.querySelector('#genre-filter');
const yearFilter = document.querySelector('#year-filter');
const countryFilter = document.querySelector('#country-filter');
const dialog = document.querySelector('#film-dialog');
const detailTitle = document.querySelector('#detail-title');
const detailContent = document.querySelector('#detail-content');
const stars = document.querySelector('#stars');
let ratings = {};
try {
  const storedRatings = JSON.parse(localStorage.getItem('film-catalog-ratings') || '{}');
  if (storedRatings && typeof storedRatings === 'object' && !Array.isArray(storedRatings)) ratings = storedRatings;
} catch {
  ratings = {};
}
let selectedFilm = null;

function renderStars() {
  stars.replaceChildren();
  for (let value = 1; value <= 5; value++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = value <= (ratings[selectedFilm.id] || 0) ? '★' : '☆';
    button.setAttribute('aria-label', `Оценить на ${value} из 5`);
    button.setAttribute('aria-pressed', String(ratings[selectedFilm.id] === value));
    button.addEventListener('click', () => saveRating(value));
    stars.append(button);
  }
}

function saveRating(value) {
  if (value) ratings[selectedFilm.id] = value;
  else delete ratings[selectedFilm.id];
  try {
    localStorage.setItem('film-catalog-ratings', JSON.stringify(ratings));
  } catch {
    status.textContent = 'Не удалось сохранить оценку в браузере.';
  }
  renderStars();
}

document.querySelector('#clear-rating').addEventListener('click', () => saveRating(0));
document.querySelector('#close-dialog').addEventListener('click', () => dialog.close());

async function showDetails(film) {
  selectedFilm = film;
  detailTitle.textContent = film.title;
  detailContent.replaceChildren();
  const fields = [
    ['Год', film.year],
    ['Описание', film.description],
    ['Страна', film.country],
    ['Режиссёр', film.director],
    ['Рейтинг', film.rating != null ? `${film.rating} / 10` : ''],
    ['Жанр', (film.genres || []).join(', ')]
  ];
  let directorValue;
  for (const [label, value] of fields) {
    const paragraph = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = `${label}: `;
    const text = document.createElement('span');
    text.textContent = value || 'Не указано';
    if (label === 'Режиссёр') directorValue = text;
    paragraph.append(strong, text);
    detailContent.append(paragraph);
  }
  renderStars();
  if (!dialog.open) dialog.showModal();
  if (!film.director && film.id > 0) {
    const director = await loadDirector(film.id);
    if (selectedFilm === film && dialog.open) directorValue.textContent = director || 'Не указано';
  }
}

const wantedCount = document.querySelector('#wanted-count');
const watchedCount = document.querySelector('#watched-count');

// Записи из прежнего списка автоматически попадают в «Хочу посмотреть».
let saved = loadSaved().map(film => ({
  ...film,
  status: film.status === 'watched' ? 'watched' : 'wanted'
}));
let results = [...sampleFilms];
let view = 'results';
let pending;
let message = '';

function update() {
  wantedCount.textContent = String(saved.filter(film => film.status === 'wanted').length);
  watchedCount.textContent = String(saved.filter(film => film.status === 'watched').length);
  for (const [name, button] of Object.entries(buttons)) {
    button.classList.toggle('active', view === name);
  }

  const titles = {
    results: 'Результаты поиска',
    wanted: 'Хочу посмотреть',
    watched: 'Просмотрено'
  };
  heading.textContent = titles[view];
  const items = view === 'results' ? [...results] : saved.filter(film => film.status === view);

  const genre = genreFilter.value.trim().toLocaleLowerCase();
  const year = yearFilter.value.trim();
  const country = countryFilter.value.trim().toLocaleLowerCase();
  const filtered = items.filter(film =>
    (!genre || (film.genres || []).some(item => item.toLocaleLowerCase().includes(genre))) &&
    (!year || String(film.year) === year) &&
    (!country || (film.country || '').toLocaleLowerCase().includes(country))
  );
  if (sort.value === 'name') {
    filtered.sort((a, b) => a.title.localeCompare(b.title));
  }
  if (sort.value === 'year') {
    filtered.sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));
  }

  status.textContent = message || (filtered.length ? '' : view === 'results' ? 'Ничего не найдено.' : 'Список пока пуст.');
  renderFilms(filtered, saved, (film, newStatus) => {
    saved = saved.filter(item => item.id !== film.id);
    if (newStatus) {
      saved.push({ ...film, status: newStatus });
    }
    message = saveFilms(saved) ? '' : 'Не удалось сохранить список в браузере.';
    update();
  }, showDetails);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const value = query.value.trim();
  if (value.length < 2 || value.length > 100) {
    message = 'Введите от 2 до 100 символов.';
    update();
    return;
  }
  if (pending) {
    pending.abort();
  }
  const controller = new AbortController();
  pending = controller;
  view = 'results';
  results = [];
  message = 'Загрузка…';
  update();
  try {
    const response = await searchFilms(value, controller.signal);
    if (pending !== controller) return;
    results = response.films;
    message = response.offline ? 'API недоступен. Показаны совпадения из тестового каталога.' : '';
  } catch (error) {
    if (error.name === 'AbortError') return;
    message = 'Не удалось загрузить данные. Проверьте подключение и повторите поиск.';
  } finally {
    if (pending === controller) {
      pending = null;
      update();
    }
  }
});

for (const [name, button] of Object.entries(buttons)) {
  button.addEventListener('click', () => {
    view = name;
    message = '';
    update();
  });
}
sort.addEventListener('change', update);
update();

for (const filter of [genreFilter, yearFilter, countryFilter]) {
  filter.addEventListener('input', update);
}
document.querySelector('#reset-filters').addEventListener('click', () => {
  genreFilter.value = '';
  yearFilter.value = '';
  countryFilter.value = '';
  update();
});


async function loadInitialCatalog() {
  if (pending) pending.abort();
  const controller = new AbortController();
  pending = controller;
  message = 'Загрузка фильмов…';
  update();
  try {
    const response = await searchFilms('', controller.signal);
    if (pending !== controller) return;
    results = response.films;
    message = response.offline ? 'API недоступен. Показаны фильмы из локального каталога.' : '';
  } catch (error) {
    if (error.name !== 'AbortError') message = 'Не удалось загрузить фильмы.';
  } finally {
    if (pending === controller) {
      pending = null;
      update();
    }
  }
}
document.querySelector('#show-all').addEventListener('click', () => {
  query.value = '';
  genreFilter.value = '';
  yearFilter.value = '';
  countryFilter.value = '';
  view = 'results';
  loadInitialCatalog();
});

loadInitialCatalog();
