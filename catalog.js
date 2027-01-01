const books = [
  { title: 'Белые ночи', author: 'Фёдор Достоевский', genre: 'Классика', tags: ['Повести'], cover: 'night', shelf: '#d6dae1', description: 'Четыре петербургские ночи меняют жизнь одинокого мечтателя, повстречавшего Настеньку.' },
  { title: 'Вишнёвый сад', author: 'Антон Чехов', genre: 'Пьесы', cover: 'orchard', shelf: '#eee0de', description: 'Семья Раневской возвращается в родовое имение, судьбу которого предстоит решить на торгах.' },
  { title: 'Таинственный остров', author: 'Жюль Верн', genre: 'Приключения', tags: ['Романы', 'Фантастика', 'Научная фантастика'], cover: 'sea', shelf: '#d6e2d7', description: 'Пятеро беглецов оказываются на незнакомом острове и пытаются устроить там жизнь.' },
  { title: 'Герой нашего времени', author: 'Михаил Лермонтов', genre: 'Классика', tags: ['Романы'], cover: 'sand', shelf: '#ece1d0', description: 'История Печорина складывается из встреч, чужих рассказов и страниц его журнала.' },
  { title: 'Капитанская дочка', author: 'Александр Пушкин', genre: 'Классика', tags: ['Романы', 'Историческая проза'], cover: 'iron', shelf: '#e9d9d4', description: 'Молодой офицер Пётр Гринёв попадает в крепость накануне восстания Пугачёва.' },
  { title: 'Чайка', author: 'Антон Чехов', genre: 'Пьесы', cover: 'fog', shelf: '#dde5e7', description: 'В загородной усадьбе пересекаются судьбы людей, мечтающих о любви и признании.' },
  { title: 'Остров сокровищ', author: 'Роберт Льюис Стивенсон', genre: 'Приключения', tags: ['Романы'], cover: 'forest', shelf: '#dfe3d5', description: 'Джим Хокинс находит карту и отправляется на поиски клада вместе с командой корабля.' },
  { title: 'Записки сумасшедшего', author: 'Николай Гоголь', genre: 'Классика', tags: ['Повести'], cover: 'violet', shelf: '#e1dbe7', description: 'Петербургский чиновник описывает свою жизнь в дневнике, где повседневность постепенно уступает место фантазии.' },
  { title: 'Хамелеон', author: 'Антон Чехов', genre: 'Рассказы', cover: 'orchard', shelf: '#eee0de', description: 'Полицейский надзиратель разбирается, чья собака укусила прохожего.' },
  { title: 'Мцыри', author: 'Михаил Лермонтов', genre: 'Поэзия', cover: 'forest', shelf: '#dfe3d5', description: 'Воспитанник монастыря бежит в горы и впервые оказывается на свободе.' },
  { title: 'Сказка о рыбаке и рыбке', author: 'Александр Пушкин', genre: 'Сказки и фольклор', cover: 'sea', shelf: '#d6e2d7', description: 'Старик ловит золотую рыбку, которая обещает исполнить его желания.' }
];

const search = document.querySelector('#query');
const filters = document.querySelector('#filters');
const results = document.querySelector('#results');
const count = document.querySelector('#count');
const empty = document.querySelector('#empty');
const catalog = document.querySelector('#catalog');
const details = document.querySelector('#details');
const bookDetails = document.querySelector('#book-details');
const plural = new Intl.PluralRules('ru');
const quantities = { one: 'книга', few: 'книги', many: 'книг', other: 'книги' };
const collections = {
  'С чего начать': [books[0], books[4], books[6], books[1]],
  'На один вечер': [books[0], books[1], books[5], books[7], books[8]]
};
const saved = document.querySelector('#saved');
let favorites = new Map();
try { favorites = new Map(JSON.parse(localStorage.getItem('go-read-books') || '[]')); } catch {}
let selectedGenre = 'Все';
let savedOnly = false;

const emptyTitle = empty.querySelector('h3');
const emptyText = empty.querySelector('p');
const bookmarkIcon = saved.querySelector('svg');

function markButton(book, withText = false) {
  const button = element('button', withText ? 'save-action' : 'mark');
  const key = pageTitle(book);
  button.append(bookmarkIcon.cloneNode(true));
  button.dataset.key = key;
  const label = element('span', withText ? '' : 'sr-only');
  button.append(label);
  function sync() {
    const marked = favorites.has(key);
    button.setAttribute('aria-pressed', String(marked));
    label.textContent = marked ? 'В избранном' : 'В избранное';
    button.title = marked ? 'Убрать из избранного' : 'Добавить в избранное';
    button.setAttribute('aria-label', button.title + ' — ' + book.title);
  }
  sync();
  button.onclick = () => {
    if (favorites.has(key)) favorites.delete(key);
    else favorites.set(key, book);
    try { localStorage.setItem('go-read-books', JSON.stringify([...favorites])); }
    catch { window.alert('Избранное сохранится только до перезагрузки страницы.'); }
    sync();
    if (withText || savedOnly) render();
  };
  return button;
}

function makeCover(book) {
  const cover = element('div', 'cover ' + book.cover);
  cover.setAttribute('aria-hidden', 'true');
  cover.append(element('i'), element('span', '', book.author), element('strong', '', book.title));
  return cover;
}
const statusLine = document.querySelector('#status');
const more = document.querySelector('#more');
let remote = [];
let authorSearch = false;
let nextOffset;
let pending;
let timer;
let loading = false;

function pageTitle(book) {
  if (book.gutenberg) return 'pg:' + book.gutenberg;
  if (book.work) return 'ol:' + book.work;
  return book.page || book.title + ' (' + book.author.split(' ').at(-1) + ')';
}

// Put more specific genres before literary forms when choosing the card label.
const literaryGenres = [
  ['Антиутопии', ['Антиутопии'], ['dystopias', 'dystopian fiction', 'fiction dystopian']],
  ['Научно-популярная литература', [], ['popular science', 'science popular works']],
  ['Научная фантастика', ['Научно-фантастические романы', 'Научно-фантастические рассказы'], ['science fiction', 'fiction science fiction']],
  ['Детективы', ['Детективы', 'Детективные романы'], ['detective and mystery stories', 'detective and mystery fiction', 'mystery fiction', 'fiction mystery detective']],
  ['Фэнтези', ['Фэнтези'], ['fantasy fiction', 'fiction fantasy']],
  ['Фантастика', ['Фантастические романы', 'Фантастические рассказы'], []],
  ['Историческая проза', ['Исторические романы', 'Исторические повести'], ['historical fiction', 'fiction historical']],
  ['Приключения', ['Приключенческие романы', 'Приключенческие повести'], ['adventure stories', 'adventure fiction', 'fiction action adventure']],
  ['Сказки и фольклор', ['Сказки', 'Басни', 'Былины', 'Легенды'], ['fairy tales', 'fables', 'folklore', 'fiction fairy tales folk tales legends mythology']],
  ['Поэзия', ['Стихотворения', 'Поэмы', 'Баллады', 'Сонеты'], ['poetry', 'poems']],
  ['Пьесы', ['Пьесы', 'Комедии', 'Трагедии', 'Драмы'], ['plays', 'drama']],
  ['Рассказы', ['Рассказы', 'Новеллы'], ['short stories', 'fiction short stories']],
  ['Повести', ['Повести'], ['novellas']],
  ['Романы', ['Романы'], ['novels']]
];
const wikiCategories = literaryGenres.flatMap(([, categories]) => categories);
const librarySubjects = ['fiction', ...literaryGenres.flatMap(([, , subjects]) => subjects)];
const librarySubjectFilter = librarySubjects.map(subject => 'subject:"' + subject + '"').join(' OR ');
const nonLiterarySubjects = new Set(['nonfiction', 'non fiction', 'literary criticism',
  'history and criticism', 'study guides', 'textbooks']);

function bookGenres(book) {
  const genre = book.genre === 'Антиутопия' ? 'Антиутопии' : book.genre;
  const labels = [genre, ...(book.tags || [])];
  if (labels.some(label => ['Научная фантастика', 'Антиутопии', 'Фэнтези'].includes(label))) {
    labels.push('Фантастика');
  }
  return labels;
}

function matchesGenre(book) {
  if (selectedGenre === 'Все') return true;
  return collections[selectedGenre]?.includes(book) || bookGenres(book).includes(selectedGenre);
}

const writers = new Map();
for (const name of [...books.map(book => book.author), 'Антон Павлович Чехов',
  'Лев Толстой', 'Иван Тургенев', 'Иван Бунин', 'Александр Куприн', 'Михаил Булгаков']) {
  const words = normalize(name).split(' ');
  const surname = words.pop();
  const author = writers.get(surname)?.author || name;
  for (const prefix of [[], words, words.map(word => word[0])]) {
    writers.set([...prefix, surname].join(' '), { author, surname });
    writers.set([surname, ...prefix].join(' '), { author, surname });
  }
}

function wordsOf(text) {
  return normalize(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function catalogEntry({title: page, categories = []}, writer) {
  const categoryNames = categories.map(c => c.title.split(':').at(-1));
  const [genre, ...tags] = literaryGenres.filter(([, names]) =>
    names.some(name => categoryNames.includes(name))).map(([label]) => label);
  const parts = page.match(/^(.+) \(([^()]+)\)$/);
  if (!genre || !parts || page.includes('/')) return;
  const author = parts[2].split(';')[0].trim();
  const key = wordsOf(author);
  if (writer && key !== writer.surname && writers.get(key)?.author !== writer.author) return;
  let hash = 0;
  for (const char of normalize(page)) hash = (Math.imul(hash, 31) + char.codePointAt(0)) >>> 0;
  const style = books[hash % books.length];
  return { page, title: parts[1], author: writers.get(key)?.author || author,
    genre, tags, cover: style.cover, shelf: style.shelf };
}

const orwell = {
  work: 'OL1168083W', title: '1984', author: 'Джордж Оруэлл', genre: 'Антиутопии', tags: ['Романы'],
  cover: 'iron', shelf: '#e9d9d4',
  description: 'Уинстон Смит переписывает прошлое по приказу партии. Однажды он начинает вести собственный дневник.'
};
const catalogBooks = [
  ...books, orwell,
  { gutenberg: 1164, title: 'Железная пята', author: 'Джек Лондон', genre: 'Антиутопии', tags: ['Романы'], cover: 'iron', shelf: '#e9d9d4',
    description: 'Эвис Эвергард рассказывает, как в Америке будущего к власти пришла олигархия.' },
  { gutenberg: 35, title: 'Машина времени', author: 'Герберт Уэллс', genre: 'Научная фантастика', tags: ['Романы'], cover: 'violet', shelf: '#e1dbe7',
    description: 'Путешественник попадает в 802701 год и узнаёт, почему жители будущего боятся темноты.' },
  { gutenberg: 36, title: 'Война миров', author: 'Герберт Уэллс', genre: 'Научная фантастика', tags: ['Романы'], cover: 'night', shelf: '#d6dae1',
    description: 'На юге Англии приземляется загадочный цилиндр. Вскоре на дорогах появляются марсианские треножники.' },
  { gutenberg: 14474, title: 'История свечи', author: 'Майкл Фарадей', genre: 'Научно-популярная литература', cover: 'sand', shelf: '#ece1d0',
    description: 'В шести лекциях Фарадей показывает, что пламя обычной свечи может рассказать о химии и физике.' },
  { gutenberg: 1228, title: 'Происхождение видов', author: 'Чарльз Дарвин', genre: 'Научно-популярная литература', cover: 'forest', shelf: '#dfe3d5',
    description: 'Дарвин объясняет естественный отбор на примерах из жизни растений и животных.' },
  { gutenberg: 2852, title: 'Собака Баскервилей', author: 'Артур Конан Дойл', genre: 'Детективы', tags: ['Повести'], cover: 'fog', shelf: '#dde5e7',
    description: 'Холмс и Ватсон расследуют загадочную смерть на болотах Девоншира.' },
  { gutenberg: 1661, title: 'Приключения Шерлока Холмса', author: 'Артур Конан Дойл', genre: 'Детективы', tags: ['Рассказы'], cover: 'night', shelf: '#d6dae1',
    description: 'Доктор Ватсон вспоминает двенадцать расследований своего друга с Бейкер-стрит.' },
  { gutenberg: 11, title: 'Алиса в Стране чудес', author: 'Льюис Кэрролл', genre: 'Фэнтези', tags: ['Сказки и фольклор'], cover: 'orchard', shelf: '#eee0de',
    description: 'Алиса бежит за Белым Кроликом и попадает в мир, где даже время может обидеться.' },
  { gutenberg: 55, title: 'Удивительный волшебник из страны Оз', author: 'Лаймен Фрэнк Баум', genre: 'Фэнтези', tags: ['Сказки и фольклор', 'Приключения'], cover: 'sea', shelf: '#d6e2d7',
    description: 'Дороти и её друзья идут по дороге из жёлтого кирпича в Изумрудный город.' }
];
const orwellNames = ['оруэлл', 'оруэлла', 'орвелл', 'орвелла', 'orwell'];
const translations = {
  OL1168007W: 'Скотный двор', OL1168015W: 'Дни в Бирме', OL1168209W: 'Да здравствует фикус!',
  OL1168017W: 'Дочь священника', OL1168021W: 'Глотнуть воздуха'
};
const cache = new Map();
let library = [];
let libraryLoading = false;
let libraryError = false;
let lastRequest = 0;

function libraryQuery(query) {
  const tokens = query.split(' ');
  const byOrwell = tokens.some(t => orwellNames.includes(t));
  const title = tokens.filter(t => !orwellNames.includes(t) && !['джордж','джорджа','george'].includes(t)).join(' ');
  if (query === '1984' || query === 'nineteen eighty four' || (byOrwell && title === '1984')) {
    return { featured: true };
  }
  if (byOrwell || query === 'скотный двор') {
    return { featured: !title, filter: 'author_key:OL118077A', orwellOnly: true, title };
  }
  if (query.length < 3 || writers.has(query)) return {};
  return { filter: '(title:"' + query + '" OR author:"' + query + '")' };
}

async function searchLibrary(query, plan, controller) {
  const delay = Math.max(0, lastRequest + 1050 - Date.now());
  if (delay) await new Promise(resolve => setTimeout(resolve, delay));
  if (controller.signal.aborted) return;
  let docs = cache.get(plan.filter);
  if (!docs) {
    lastRequest = Date.now();
    const params = new URLSearchParams({
      q: plan.filter + ' AND (' + librarySubjectFilter + ')', lang: 'ru', limit: '30',
      fields: 'key,title,author_name,author_key,subject,editions,editions.title'
    });
    const response = await fetch('https://openlibrary.org/search.json?' + params,
      { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]) });
    if (!response.ok) throw new Error('Open Library');
    docs = (await response.json()).docs;
    if (!Array.isArray(docs)) throw new Error('Open Library');
    if (cache.size >= 40) cache.delete(cache.keys().next().value);
    cache.set(plan.filter, docs);
  }
  if (pending !== controller) return;
  const rows = [];
  for (const doc of docs) {
    const work = doc.key?.match(/^\/works\/(OL\d+W)$/)?.[1];
    const author = doc.author_name?.[0];
    if (!work || !author || !doc.title || work === orwell.work) continue;
    const subjects = (doc.subject || []).map(wordsOf);
    const popularScience = subjects.includes('popular science') || subjects.includes('science popular works');
    if (!popularScience && subjects.some(subject => nonLiterarySubjects.has(subject))) continue;
    const tags = literaryGenres.filter(([, , names]) => names.some(name =>
      subjects.some(subject => subject === name || (name.startsWith('fiction ') && subject.startsWith(name + ' ')))
    )).map(([label]) => label);
    if (!tags.length && !subjects.some(subject => subject === 'fiction' || subject.startsWith('fiction '))) continue;
    const edition = doc.editions?.docs?.[0]?.title || '';
    const title = translations[work] || (/[а-яё]/i.test(edition) && edition.length < 100 ? edition : doc.title);
    if (plan.orwellOnly && (!translations[work] || doc.author_key?.[0] !== 'OL118077A')) continue;
    const authorMatch = wordsOf(author) === query || wordsOf(author).split(' ').at(-1) === query;
    const term = plan.title ?? query;
    if (!authorMatch && ![title, doc.title].some(t => wordsOf(t).includes(term))) continue;
    const style = books[Number(work.slice(2,-1)) % books.length];
    rows.push({work, title, author: plan.orwellOnly ? orwell.author : author,
      genre: tags[0] || 'Художественная литература', tags: tags.slice(1),
      cover: style.cover, shelf: style.shelf, authorMatch});
  }
  const byAuthor = rows.some(row => row.authorMatch);
  library.push(...rows.filter(row => !byAuthor || row.authorMatch));
}

function showLibraryBook(book, title) {
  const info = element('div', 'info');
  info.append(title, element('p', '', book.author + ' · ' + book.genre));
  if (book.description) info.append(element('p', '', book.description));
  const actions = element('div', 'actions');
  function link(label, url) {
    const a = element('a', '', label);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    actions.append(a);
  }
  if (book.gutenberg) {
    const url = 'https://www.gutenberg.org/ebooks/' + book.gutenberg;
    link('Скачать EPUB на английском', url + '.epub3.images');
    link('Project Gutenberg ↗', url);
    link('Найти на Литрес', 'https://www.litres.ru/search/?q=' + encodeURIComponent(book.title + ' ' + book.author));
    actions.append(markButton(book, true));
    info.append(actions);
    bookDetails.replaceChildren(makeCover(book), info);
    details.showModal();
    return;
  }
  const russian = book.work === orwell.work;
  if (russian) link('Открыть на Литрес', 'https://www.litres.ru/book/dzhordzh-oruell/1984-63756166/');
  link('Издания в Open Library', 'https://openlibrary.org/works/' + encodeURIComponent(book.work));
  actions.append(markButton(book, true));
  info.append(actions, element('p', 'hint', russian
    ? 'На Литрес есть русское издание. Для полного текста может потребоваться покупка или подписка.'
    : 'В Open Library выберите издание и язык. Полный текст доступен не для всех изданий.'));
  bookDetails.replaceChildren(makeCover(book), info);
  details.showModal();
}

async function loadCatalog(offset = 0) {
  timer = null;
  pending?.abort();
  const controller = new AbortController();
  pending = controller;
  const timeout = setTimeout(() => controller.abort(), 18000);
  loading = true;
  statusLine.hidden = false;
  statusLine.textContent = 'Ищем книги…';
  if (!offset) {
    const term = wordsOf(search.value);
    const plan = libraryQuery(term);
    library = plan.featured ? [orwell] : [];
    libraryError = false;
    libraryLoading = Boolean(plan.filter);
    if (libraryLoading) {
      searchLibrary(term, plan, controller).catch(() => {
        if (pending === controller) libraryError = true;
      }).finally(() => {
        if (pending === controller) {
          libraryLoading = false;
          render();
        }
      });
    }
    render();
  }
  more.hidden = true;
  try {
    const query = wordsOf(search.value);
    const writer = writers.get(query);
    const term = writer?.surname || query;
    const params = new URLSearchParams({
      action: 'query', generator: 'search', format: 'json', formatversion: '2', origin: '*',
      gsrsearch: 'intitle:"' + term + '" incategory:"' + wikiCategories.join('|') + '"',
      gsrnamespace: '0', gsrlimit: '24', gsroffset: String(offset),
      prop: 'categories', cllimit: 'max', clcategories: wikiCategories.map(g => 'Категория:' + g).join('|')
    });
    const response = await fetch('https://ru.wikisource.org/w/api.php?' + params,
      { signal: controller.signal });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    if (pending !== controller) return;
    if (data.error) throw new Error(data.error.code);
    const seen = new Set([...localMatches(), ...remote].map(book => normalize(pageTitle(book))));
    const entries = (data.query?.pages || []).sort((a, b) => a.index - b.index)
      .map(page => catalogEntry(page, writer)).filter(Boolean);
    if (offset === 0) {
      authorSearch = Boolean(writer) || entries.some(book => wordsOf(book.author).split(' ').at(-1) === query);
    }
    for (const book of entries) {
      const author = wordsOf(book.author);
      if (authorSearch && !writer && author.split(' ').at(-1) !== query) continue;
      if (!authorSearch && !wordsOf(book.title).includes(query) && !author.includes(query)) continue;
      if (seen.has(normalize(book.page))) continue;
      seen.add(normalize(book.page));
      remote.push(book);
    }
    nextOffset = data.continue?.gsroffset;
    statusLine.hidden = true;
    more.textContent = 'Показать ещё';
  } catch {
    if (pending !== controller) return;
    statusLine.textContent = 'Викитека не ответила. Проверьте подключение и повторите поиск.';
    nextOffset = offset;
    more.textContent = 'Повторить поиск';
  } finally {
    clearTimeout(timeout);
    if (pending === controller) {
      loading = false;
      render();
    }
  }
}

function updateSearch(immediate = false) {
  if (search.value.trim()) savedOnly = false;
  clearTimeout(timer);
  timer = null;
  pending?.abort();
  pending = null;
  remote = [];
  library = [];
  libraryLoading = libraryError = false;
  authorSearch = false;
  nextOffset = undefined;
  statusLine.hidden = true;
  loading = Boolean(wordsOf(search.value));
  const location = new URL(window.location.href);
  if (search.value.trim()) location.searchParams.set('query', search.value.trim());
  else location.searchParams.delete('query');
  if (location.protocol !== 'file:') history.replaceState(null, '', location);
  render();
  if (loading) {
    if (immediate) loadCatalog();
    else timer = setTimeout(loadCatalog, 450);
  }
}

more.addEventListener('click', () => loadCatalog(nextOffset));

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function normalize(value) {
  return value.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();
}

function openDetails(book) {
  const title = element('h2', '', book.title);
  title.id = 'book-title';
  if (book.work || book.gutenberg) return showLibraryBook(book, title);
  const page = pageTitle(book).replaceAll(' ', '_');
  const source = element('a', 'source', 'Викитека ↗');
  source.href = 'https://ru.wikisource.org/wiki/' + encodeURIComponent(page);
  source.target = '_blank';
  source.rel = 'noopener';
  const download = element('a', 'download', 'Скачать EPUB');
  download.href = 'https://ws-export.wmcloud.org/?' +
    new URLSearchParams({ lang: 'ru', page, format: 'epub' });
  const actions = element('div', 'actions');
  if (/Android/i.test(navigator.userAgent)) {
    const open = element('a', 'open', 'Открыть в Go Read');
    open.href = 'goread://wikisource?title=' + encodeURIComponent(pageTitle(book));
    actions.append(open);
  }
  actions.append(download);
  const info = element('div', 'info');
  info.append(title, element('p', '', [book.author, book.genre].filter(Boolean).join(' · ')));
  if (book.description) info.append(element('p', '', book.description));
  actions.append(markButton(book, true));
  info.append(actions, source);
  bookDetails.replaceChildren(makeCover(book), info);
  if (!actions.querySelector(".open")) {
    info.append(element('p', 'hint', 'Откройте скачанный EPUB в Go Read через «Добавить».'));
  }
  details.showModal();
}

function localMatches() {
  const query = wordsOf(search.value);
  const writer = writers.get(query);
  const tokens = query.split(' ');
  return (savedOnly ? [...favorites.values()] : catalogBooks).filter((book) => {
    if (writer) return book.author === writer.author;
    if (authorSearch) return wordsOf(book.author).split(' ').at(-1) === query;
    const searchable = wordsOf([book.title, book.author].join(' '));
    return tokens.every((token) => searchable.includes(token));
  });
}

function render() {
  const matches = localMatches();
  saved.setAttribute('aria-pressed', String(savedOnly));
  const searching = Boolean(search.value.trim());
  filters.hidden = savedOnly;
  emptyTitle.textContent = savedOnly ? 'Здесь будут ваши книги' : 'Книги не найдены';
  emptyText.textContent = savedOnly ? 'Нажмите на закладку рядом с книгой, чтобы сохранить её в этом браузере.' : 'Попробуйте другое название или фамилию автора.';
  document.querySelector('#catalog-title').textContent = savedOnly ? 'Избранное' : searching ? 'Результаты' : 'Жанры и подборки';
  matches.push(...remote);
  const seen = new Set(matches.map(b => wordsOf(b.title) + '|' + wordsOf(b.author).split(' ').at(-1)));
  for (const book of library) {
    if (authorSearch && !book.authorMatch) continue;
    const key = wordsOf(book.title) + '|' + wordsOf(book.author).split(' ').at(-1);
    if (!seen.has(key)) matches.push(book);
    seen.add(key);
  }
  if (!loading && libraryError && statusLine.hidden) {
    statusLine.hidden = false;
    statusLine.textContent = 'Open Library временно недоступна. Повторите поиск позже.';
  }
  more.hidden = loading || libraryLoading || nextOffset === undefined;
  const visibleBooks = matches.filter(matchesGenre);
  results.replaceChildren(...visibleBooks.map((book) => {
    const article = element('article');
    const button = element('button', 'book');
    button.type = 'button';
    button.setAttribute('aria-label', [book.title, book.author].join(', '));
    button.addEventListener('click', () => openDetails(book));

    const visual = element('div', 'book-visual');
    visual.style.setProperty('--shelf', book.shelf);
    visual.setAttribute('aria-hidden', 'true');
    visual.append(makeCover(book));

    const caption = element('div', 'caption');
    caption.append(element('strong', '', book.title), element('small', '', book.author));
    const meta = element('span', 'meta', book.genre || (book.work ? 'Open Library' : 'Викитека'));
    meta.append(element('span', '', 'Подробнее →'));
    caption.append(meta);
    button.append(visual, caption);
    article.append(button, markButton(book));
    return article;
  }));
  if (loading || libraryLoading) {
    for (let i = 0; i < 4; i++) results.append(element('div', 'skeleton'));
  }
  const quantity = plural.select(visibleBooks.length);
  count.textContent = visibleBooks.length + ' ' + quantities[quantity];
  if (searching && selectedGenre !== 'Все') {
    emptyTitle.textContent = 'Книг этого жанра не найдено';
    emptyText.textContent = 'Выберите «Все» или измените запрос.';
  }
  empty.hidden = loading || libraryLoading || visibleBooks.length !== 0 || !statusLine.hidden;
  for (const button of filters.children) {
    const genre = button.textContent;
    button.hidden = searching && Boolean(collections[genre]);
    button.setAttribute('aria-pressed', String(button.textContent === selectedGenre));
  }
}

for (const genre of ['Все', 'Классика', ...literaryGenres.map(([label]) => label), ...Object.keys(collections)]) {
  const button = element('button', '', genre);
  button.type = 'button';
  button.addEventListener('click', () => {
    selectedGenre = genre;
    render();
  });
  filters.append(button);
}

document.querySelector('#search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  savedOnly = false;
  selectedGenre = 'Все';
  updateSearch(true);
  catalog.scrollIntoView({ block: 'start' });
});
search.addEventListener('input', () => {
  selectedGenre = 'Все';
  updateSearch();
});
function showCollection(onlySaved) {
  savedOnly = onlySaved;
  search.value = '';
  selectedGenre = 'Все';
  updateSearch();
  catalog.scrollIntoView();
}
saved.addEventListener('click', () => showCollection(!savedOnly));
document.querySelector('.top-link').onclick = () => showCollection(false);
document.querySelectorAll('.suggest button').forEach(button => {
  button.onclick = () => {
    search.value = button.textContent;
    document.querySelector('#search-form').requestSubmit();
  };
});
document.querySelector('#reset').addEventListener('click', () => {
  savedOnly = false;
  search.value = '';
  selectedGenre = 'Все';
  updateSearch();
  search.focus();
});
search.value = new URLSearchParams(location.search).get('query') || '';
updateSearch(true);
