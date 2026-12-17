const grid = document.querySelector('#grid');

export function renderFilms(films, saved, onChange, onDetails) {
  grid.replaceChildren();
  for (const film of films) {
    const card = document.createElement('article');
    card.className = 'card';
    const detailButton = document.createElement('button');
    detailButton.type = 'button';
    detailButton.className = 'film-detail-button';
    detailButton.setAttribute('aria-label', `Подробнее: ${film.title}`);
    let poster;
    if (film.image && /^https:\/\//.test(film.image)) {
      poster = document.createElement('img');
      poster.className = 'poster';
      poster.src = film.image;
      poster.alt = '';
      poster.loading = 'lazy';
    } else {
      poster = document.createElement('div');
      poster.className = 'placeholder';
      poster.textContent = 'Нет постера';
    }
    const title = document.createElement('h3');
    title.textContent = film.title;
    detailButton.append(poster, title);
    detailButton.addEventListener('click', () => onDetails(film));
    const body = document.createElement('div');
    body.className = 'card-body';
    const info = document.createElement('p');
    info.textContent = `${film.year} · ${(film.genres || []).join(', ') || 'Жанр не указан'}`;
    const current = saved.find(item => item.id === film.id)?.status;
    const wanted = document.createElement('button');
    wanted.type = 'button';
    wanted.textContent = current === 'wanted' ? 'Убрать из «Хочу посмотреть»' : 'Хочу посмотреть';
    wanted.addEventListener('click', () => onChange(film, current === 'wanted' ? null : 'wanted'));
    const watched = document.createElement('button');
    watched.type = 'button';
    watched.textContent = current === 'watched' ? 'Убрать из «Просмотрено»' : 'Просмотрено';
    watched.addEventListener('click', () => onChange(film, current === 'watched' ? null : 'watched'));
    body.append(info, wanted, watched);
    card.append(detailButton, body);
    grid.append(card);
  }
}
