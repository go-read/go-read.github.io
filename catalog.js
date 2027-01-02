const themeToggle = document.querySelector('#theme-toggle');
function applyTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#000000' : '#f8f7f2';
  themeToggle.title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
  themeToggle.setAttribute('aria-label', themeToggle.title);
}
applyTheme(document.documentElement.dataset.theme === 'dark');
themeToggle.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme !== 'dark');
  try { localStorage.setItem('go-read-theme', document.documentElement.dataset.theme); } catch {}
});

const books = [
  { title: 'Белые ночи', author: 'Фёдор Достоевский', size: 'Короткие', genre: 'Классика', tags: ['Повести'], cover: 'night', shelf: '#d6dae1', description: 'Четыре петербургские ночи меняют жизнь одинокого мечтателя, повстречавшего Настеньку.' },
  { title: 'Вишнёвый сад', author: 'Антон Чехов', size: 'Короткие', genre: 'Пьесы', cover: 'orchard', shelf: '#eee0de', description: 'Семья Раневской возвращается в родовое имение, судьбу которого предстоит решить на торгах.' },
  { title: 'Таинственный остров', author: 'Жюль Верн', size: 'Длинные', genre: 'Приключения', tags: ['Романы', 'Фантастика', 'Научная фантастика'], cover: 'sea', shelf: '#d6e2d7', description: 'Пятеро беглецов оказываются на незнакомом острове и пытаются устроить там жизнь.' },
  { title: 'Герой нашего времени', author: 'Михаил Лермонтов', size: 'Средние', genre: 'Классика', tags: ['Романы'], cover: 'sand', shelf: '#ece1d0', description: 'История Печорина складывается из встреч, чужих рассказов и страниц его журнала.' },
  { title: 'Капитанская дочка', author: 'Александр Пушкин', size: 'Средние', genre: 'Классика', tags: ['Романы', 'Историческая проза'], cover: 'iron', shelf: '#e9d9d4', description: 'Молодой офицер Пётр Гринёв попадает в крепость накануне восстания Пугачёва.' },
  { title: 'Чайка', author: 'Антон Чехов', size: 'Короткие', genre: 'Пьесы', cover: 'fog', shelf: '#dde5e7', description: 'В загородной усадьбе пересекаются судьбы людей, мечтающих о любви и признании.' },
  { title: 'Остров сокровищ', author: 'Роберт Льюис Стивенсон', size: 'Длинные', genre: 'Приключения', tags: ['Романы'], cover: 'forest', shelf: '#dfe3d5', description: 'Джим Хокинс находит карту и отправляется на поиски клада вместе с командой корабля.' },
  { title: 'Записки сумасшедшего', author: 'Николай Гоголь', size: 'Короткие', genre: 'Классика', tags: ['Повести'], cover: 'violet', shelf: '#e1dbe7', description: 'Петербургский чиновник описывает свою жизнь в дневнике, где повседневность постепенно уступает место фантазии.' },
  { title: 'Хамелеон', author: 'Антон Чехов', size: 'Короткие', genre: 'Рассказы', cover: 'orchard', shelf: '#eee0de', description: 'Полицейский надзиратель разбирается, чья собака укусила прохожего.' },
  { title: 'Мцыри', author: 'Михаил Лермонтов', size: 'Короткие', genre: 'Поэзия', cover: 'forest', shelf: '#dfe3d5', description: 'Воспитанник монастыря бежит в горы и впервые оказывается на свободе.' },
  { title: 'Сказка о рыбаке и рыбке', author: 'Александр Пушкин', size: 'Короткие', genre: 'Сказки и фольклор', cover: 'sea', shelf: '#d6e2d7', description: 'Старик ловит золотую рыбку, которая обещает исполнить его желания.' }
];

const search = document.querySelector('#query');
const filters = document.querySelector('#filters');
const categoryDialog = document.querySelector('#category-dialog');
const quickGenres = document.querySelector('#quick-genres');
const mainGenres = ['Все', 'Классика', 'Фантастика', 'Детективы', 'Фэнтези', 'Антиутопии'];
const results = document.querySelector('#results');
const count = document.querySelector('#count');
const empty = document.querySelector('#empty');
const catalog = document.querySelector('#catalog');
const details = document.querySelector('#details');
const bookDetails = document.querySelector('#book-details');
const plural = new Intl.PluralRules('ru');
const quantities = { one: 'книга', few: 'книги', many: 'книг', other: 'книги' };
const saved = document.querySelector('#saved');
let favorites = new Map();
try { favorites = new Map(JSON.parse(localStorage.getItem('go-read-books') || '[]')); } catch {}
let selectedGenre = 'Все';
let selectedForm = '';
let collection = '';
let lengthFilter = '';
let formats = [];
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
  if (book.poem) return 'poem:' + book.title;
  if (book.gutenberg) return 'pg:' + book.gutenberg;
  if (book.fadedPage) return 'fp:' + book.fadedPage;
  if (book.work) return 'ol:' + book.work;
  return book.page || book.title + ' (' + book.author.split(' ').at(-1) + ')';
}

const librarySubjects = ['fiction', ...literaryGenres.flatMap(([, , subjects]) => subjects)];
const librarySubjectFilter = librarySubjects.map(subject => 'subject:"' + subject + '"').join(' OR ');
const nonLiterarySubjects = new Set(['nonfiction', 'non fiction', 'literary criticism',
  'history and criticism', 'study guides', 'textbooks']);

const sections = ['Проза', 'Поэзия', 'Драматургия', 'Сказки и фольклор', 'Научная литература'];

// Use one shelf per work, including works with several forms, such as novels in verse.
function bookSection(book, labels) {
  if (labels.includes('Сказки и фольклор')) return 'Сказки и фольклор';
  if (labels.includes('Научно-популярная литература') || book.forms.includes('Научные труды')) return 'Научная литература';
  if (book.forms.includes('Пьесы')) return 'Драматургия';
  if (book.forms.includes('Поэзия')) return 'Поэзия';
  return 'Проза';
}

function bookGenres(book) {
  const genre = book.genre === 'Антиутопия' ? 'Антиутопии' : book.genre;
  const labels = [genre, ...(book.tags || [])];
  if (labels.some(label => ['Научная фантастика', 'Антиутопии', 'Фэнтези'].includes(label))) {
    labels.push('Фантастика');
  }
  const section = bookSection(book, labels);
  return [...new Set([section, ...labels.filter(label => !literaryForms.includes(label))])];
}

function fileFormats(book) {
  if (book.poem) return ['FB2', 'HTML'];
  if (book.work) return [];
  if (book.gutenberg) return ['EPUB', 'HTML'];
  if (book.fadedPage) return ['EPUB', 'HTML', 'PDF'];
  return ['EPUB', 'PDF'];
}

function matchesFilters(book) {
  if (collection && !collections[collection](book)) return false;
  if (selectedGenre !== 'Все' && !bookGenres(book).includes(selectedGenre)) return false;
  if (selectedForm && !book.forms.includes(selectedForm)) return false;
  if (lengthFilter && book.size !== lengthFilter) return false;
  return !formats.length || formats.some(format => fileFormats(book).includes(format));
}

const writers = new Map();
for (const name of [...books.map(book => book.author), 'Антон Павлович Чехов',
  'Николай Некрасов', 'Сергей Есенин', 'Владимир Маяковский', 'Всеволод Гаршин',
  'Александр Афанасьев', 'Василий Жуковский', 'Николай Лесков',
  'Аркадий Аверченко', 'Влас Дорошевич', 'Леонид Андреев', 'Ганс Христиан Андерсен',
  'Дмитрий Мамин-Сибиряк', 'Михаил Салтыков-Щедрин', 'Александр Грин', 'Борис Житков',
  'Иван Гончаров', 'Александр Островский', 'Максим Горький', 'Николай Чернышевский',
  'Александр Грибоедов', 'Уильям Шекспир', 'Александр Дюма',
  'Герберт Уэллс', 'Александр Беляев', 'Жюль Верн', 'Эдгар Аллан По', 'Гюстав Эмар',
  'Лев Толстой', 'Иван Тургенев', 'Иван Бунин', 'Александр Куприн', 'Михаил Булгаков']) {
  const words = normalize(name).split(' ');
  const surname = wordsOf(words.pop());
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
  const author = parts[2].split(';')[0].replace(/, \d{4}$/, '').trim();
  const key = wordsOf(author);
  if (writer && key !== writer.surname && writers.get(key)?.author !== writer.author) return;
  let hash = 0;
  for (const char of normalize(page)) hash = (Math.imul(hash, 31) + char.codePointAt(0)) >>> 0;
  const style = books[hash % books.length];
  return classifyBook({ page, categories: categoryNames, title: parts[1], author: writers.get(key)?.author || author,
    genre, tags, cover: style.cover, shelf: style.shelf });
}

const orwell = {
  work: 'OL1168083W', title: '1984', author: 'Джордж Оруэлл', size: 'Длинные', genre: 'Антиутопии', tags: ['Романы'],
  cover: 'iron', shelf: '#e9d9d4',
  description: 'Уинстон Смит переписывает прошлое по приказу партии. Однажды он начинает вести собственный дневник.'
};
const catalogBooks = [
  ...books,
  { gutenberg: 1342, title: 'Гордость и предубеждение', author: 'Джейн Остин', size: 'Длинные', genre: 'Любовная проза', tags: ['Романы', 'Классика'], cover: 'orchard', shelf: '#eee0de',
    description: 'Элизабет Беннет и мистер Дарси постепенно пересматривают свои первые впечатления друг о друге.' },
  { gutenberg: 23077, title: 'Джейн Эйр', author: 'Шарлотта Бронте', size: 'Длинные', genre: 'Любовная проза', tags: ['Романы', 'Психологическая проза', 'Классика'], cover: 'fog', shelf: '#dde5e7',
    description: 'Молодая гувернантка Джейн Эйр находит работу в Торнфилде, где её ждёт тайна хозяина поместья.' },
  { gutenberg: 514, title: 'Маленькие женщины', author: 'Луиза Мэй Олкотт', size: 'Длинные', genre: 'Классика', tags: ['Романы'], cover: 'orchard', shelf: '#eee0de',
    description: 'Четыре сестры Марч растут в Новой Англии и ищут свой путь во время Гражданской войны.' },
  { gutenberg: 1184, title: 'Граф Монте-Кристо', author: 'Александр Дюма', size: 'Длинные', genre: 'Приключения', tags: ['Романы', 'Историческая проза', 'Классика'], cover: 'sea', shelf: '#d6e2d7',
    description: 'Эдмон Дантес бежит из заключения и возвращается под чужим именем, чтобы отомстить виновным.' },
  { gutenberg: 84, title: 'Франкенштейн, или Современный Прометей', author: 'Мэри Шелли', size: 'Длинные', genre: 'Ужасы', tags: ['Романы', 'Научная фантастика', 'Классика'], cover: 'night', shelf: '#d6dae1',
    description: 'Виктор Франкенштейн оживляет созданное им существо и сталкивается с последствиями своего эксперимента.' },
  { gutenberg: 98, title: 'Повесть о двух городах', author: 'Чарльз Диккенс', size: 'Длинные', genre: 'Историческая проза', tags: ['Романы', 'Классика'], cover: 'iron', shelf: '#e9d9d4',
    description: 'Судьбы героев переплетаются в Лондоне и Париже на фоне Французской революции.' },
  { gutenberg: 155, title: 'Лунный камень', author: 'Уилки Коллинз', size: 'Длинные', genre: 'Детективы', tags: ['Романы', 'Классика'], cover: 'violet', shelf: '#e1dbe7',
    description: 'Из английского поместья исчезает индийский алмаз. Разные свидетели пытаются восстановить ход событий.' },
  { fadedPage: '20160545', title: 'О дивный новый мир', author: 'Олдос Хаксли', size: 'Длинные', genre: 'Антиутопии', tags: ['Романы', 'Научная фантастика'], cover: 'sand', shelf: '#ece1d0',
    description: 'В обществе, где людям заранее определяют их место и привычки, встреча с чужаком ставит под сомнение привычный порядок.' },
  orwell,
  { page: 'Мы (Замятин)', title: 'Мы', author: 'Евгений Замятин', genre: 'Антиутопии', tags: ['Романы', 'Научная фантастика'], cover: 'violet', shelf: '#e1dbe7',
    description: 'Инженер Д-503 ведёт дневник и постепенно начинает сомневаться в порядке Единого Государства.' },
  { page: 'Республика Южного Креста (Брюсов)', title: 'Республика Южного Креста', author: 'Валерий Брюсов', size: 'Короткие', genre: 'Антиутопии', tags: ['Рассказы'], cover: 'night', shelf: '#d6dae1',
    description: 'В благополучном на вид полярном государстве распространяется странная болезнь.' },
  { work: 'OL103123W', title: '451 градус по Фаренгейту', author: 'Рэй Брэдбери', genre: 'Антиутопии', tags: ['Романы', 'Научная фантастика'], cover: 'iron', shelf: '#e9d9d4',
    description: 'Пожарный Гай Монтэг сжигает книги по долгу службы, пока не начинает сам их читать.' },
  { gutenberg: 12163, title: 'Когда Спящий проснётся', author: 'Герберт Уэллс', genre: 'Антиутопии', tags: ['Романы', 'Научная фантастика'], cover: 'forest', shelf: '#dfe3d5',
    description: 'Проснувшись спустя два века, герой оказывается богатейшим человеком в мире, где власть сосредоточена в руках немногих.' },
  { gutenberg: 27067, title: 'Установленный срок', author: 'Энтони Троллоп', genre: 'Антиутопии', tags: ['Романы'], cover: 'sand', shelf: '#ece1d0',
    description: 'Островная республика вводит обязательный предел продолжительности жизни и сталкивается с сопротивлением собственных граждан.' },
  { title: 'Парус', author: 'Михаил Лермонтов', size: 'Короткие', genre: 'Поэзия', cover: 'sea', shelf: '#d6e2d7',
    poem: `Белеет парус одинокой
В тумане моря голубом!..
Что ищет он в стране далёкой?
Что кинул он в краю родном?..

Играют волны — ветер свищет,
И мачта гнётся и скрыпит...
Увы! он счастия не ищет
И не от счастия бежит!

Под ним струя светлей лазури,
Над ним луч солнца золотой...
А он, мятежный, просит бури,
Как будто в бурях есть покой!` },
  { title: 'Я вас любил…', author: 'Александр Пушкин', size: 'Короткие', genre: 'Поэзия', cover: 'orchard', shelf: '#eee0de',
    poem: `Я вас любил: любовь ещё, быть может,
В душе моей угасла не совсем;
Но пусть она вас больше не тревожит;
Я не хочу печалить вас ничем.
Я вас любил безмолвно, безнадёжно,
То робостью, то ревностью томим;
Я вас любил так искренно, так нежно,
Как дай вам бог любимой быть другим.` },
  { gutenberg: 1164, title: 'Железная пята', author: 'Джек Лондон', size: 'Длинные', genre: 'Антиутопии', tags: ['Романы'], cover: 'iron', shelf: '#e9d9d4',
    description: 'Эвис Эвергард рассказывает, как в Америке будущего к власти пришла олигархия.' },
  { gutenberg: 35, title: 'Машина времени', author: 'Герберт Уэллс', size: 'Средние', genre: 'Научная фантастика', tags: ['Романы'], cover: 'violet', shelf: '#e1dbe7',
    description: 'Путешественник попадает в 802701 год и узнаёт, почему жители будущего боятся темноты.' },
  { gutenberg: 36, title: 'Война миров', author: 'Герберт Уэллс', size: 'Средние', genre: 'Научная фантастика', tags: ['Романы'], cover: 'night', shelf: '#d6dae1',
    description: 'На юге Англии приземляется загадочный цилиндр. Вскоре на дорогах появляются марсианские треножники.' },
  { gutenberg: 14474, forms: ['Лекции'], title: 'История свечи', author: 'Майкл Фарадей', size: 'Средние', genre: 'Научно-популярная литература', cover: 'sand', shelf: '#ece1d0',
    description: 'В шести лекциях Фарадей показывает, что пламя обычной свечи может рассказать о химии и физике.' },
  { gutenberg: 1228, forms: ['Научные труды'], title: 'Происхождение видов', author: 'Чарльз Дарвин', size: 'Длинные', genre: 'Научно-популярная литература', cover: 'forest', shelf: '#dfe3d5',
    description: 'Дарвин объясняет естественный отбор на примерах из жизни растений и животных.' },
  { gutenberg: 2852, title: 'Собака Баскервилей', author: 'Артур Конан Дойл', size: 'Средние', genre: 'Детективы', tags: ['Повести'], cover: 'fog', shelf: '#dde5e7',
    description: 'Холмс и Ватсон расследуют загадочную смерть на болотах Девоншира.' },
  { gutenberg: 1661, title: 'Приключения Шерлока Холмса', author: 'Артур Конан Дойл', size: 'Длинные', genre: 'Детективы', tags: ['Рассказы'], cover: 'night', shelf: '#d6dae1',
    description: 'Доктор Ватсон вспоминает двенадцать расследований своего друга с Бейкер-стрит.' },
  { gutenberg: 11, title: 'Алиса в Стране чудес', author: 'Льюис Кэрролл', size: 'Средние', genre: 'Фэнтези', tags: ['Сказки и фольклор'], cover: 'orchard', shelf: '#eee0de',
    description: 'Алиса бежит за Белым Кроликом и попадает в мир, где даже время может обидеться.' },
  { gutenberg: 55, title: 'Удивительный волшебник из страны Оз', author: 'Лаймен Фрэнк Баум', size: 'Средние', genre: 'Фэнтези', tags: ['Сказки и фольклор', 'Приключения'], cover: 'sea', shelf: '#d6e2d7',
    description: 'Дороти и её друзья идут по дороге из жёлтого кирпича в Изумрудный город.' }
];
catalogBooks.forEach(classifyBook);
favorites.forEach(classifyBook);
const originalBooks = [...catalogBooks];
const pageSize = 24;
let shown = pageSize;
let hasMoreLocal = false;

function importWorks(rows) {
  if (!Array.isArray(rows) || rows.length < 100) throw Error('Incomplete catalog');
  const seen = new Set(originalBooks.map(book => workKey(pageTitle(book))));
  const additions = [];
  for (const row of rows) {
    const key = workKey(row.title);
    if (seen.has(key)) continue;
    const book = catalogEntry({
      title: row.title, categories: row.categories.map(title => ({title}))
    });
    if (!book) continue;
    if (row.author) book.author = row.author;
    if (row.page) book.page = row.page;
    if (row.popularRank) book.popularRank = row.popularRank;
    if (row.size && !row.words) book.size = row.size;
    if (row.words > 0) {
      book.size = row.words < 20000 ? 'Короткие' : row.words < 60000 ? 'Средние' : 'Длинные';
    }
    if (book.author === 'Дойль') book.author = 'Артур Конан Дойл';
    if (book.page.endsWith('(Толстой)')) {
      if (['Аэлита', 'Гиперболоид инженера Гарина', 'Золотой ключик, или Приключения Буратино'].includes(book.title)) book.author = 'Алексей Толстой';
      if (book.title === 'Упырь') book.author = 'Алексей Константинович Толстой';
    }
    if (['Пушкин', 'Достоевский', 'Чехов', 'Лермонтов', 'Гоголь', 'Тургенев'].includes(book.author.split(' ').at(-1))) {
      book.tags.push('Классика');
    }
    seen.add(key);
    additions.push(book);
  }
  if (additions.length < 50) throw Error('No usable works');
  catalogBooks.length = originalBooks.length;
  // The weekly snapshot is sorted alphabetically. Restore the reading list order.
  additions.sort((a, b) => (a.popularRank ?? Number.MAX_SAFE_INTEGER) - (b.popularRank ?? Number.MAX_SAFE_INTEGER));
  catalogBooks.push(...additions);
  render();
}

async function loadWorks() {
  const notice = document.querySelector('#catalog-status');
  const embedded = document.querySelector('#embedded-works');
  if (embedded) return importWorks(JSON.parse(embedded.textContent));
  notice.hidden = false;
  notice.textContent = 'Загружаем книги из Викитеки…';
  // Commits made by GITHUB_TOKEN may not trigger a Pages rebuild.
  const sources = ['works.json'];
  if (location.hostname === 'go-read.github.io') {
    sources.push('https://raw.githubusercontent.com/go-read/go-read.github.io/main/works.json');
  }
  let loaded = false;
  for (const source of sources) {
    try {
      const response = await fetch(source, {signal: AbortSignal.timeout(12000)});
      if (!response.ok) continue;
      const rows = await response.json();
      if (loaded && !rows.some(row => row.popularRank)) continue;
      importWorks(rows);
      notice.hidden = true;
      loaded = true;
    } catch { /* Keep the last successfully loaded catalog. */ }
  }
  if (!loaded) notice.textContent = 'Расширенный каталог недоступен. Показаны книги из подборок Go Read.';
}

const popularCollection = 'Популярное на русском';
const collections = {
  [popularCollection]: book => Boolean(book.popularRank),
  'На один вечер': book => book.size === 'Короткие',
  'На выходные': book => book.size === 'Средние',
  'Сказки и легенды': book => bookGenres(book).includes('Сказки и фольклор'),
  'Первая фантастика': book => bookGenres(book).includes('Научная фантастика'),
  'Наука простыми словами': book => book.genre === 'Научно-популярная литература',
  'С чего начать': book => [books[0], books[4], books[6], books[1]].includes(book)
};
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
    rows.push(classifyBook({work, title, author: plan.orwellOnly ? orwell.author : author,
      genre: tags[0] || 'Художественная литература', tags: tags.slice(1),
      cover: style.cover, shelf: style.shelf, authorMatch}));
  }
  const byAuthor = rows.some(row => row.authorMatch);
  library.push(...rows.filter(row => !byAuthor || row.authorMatch));
}

function bookByline(book) {
  return [...new Set([book.author, book.genre, ...book.tags, ...book.forms])].filter(Boolean).join(' · ');
}

function showLibraryBook(book, title) {
  const info = element('div', 'info');
  info.append(title, element('p', '', bookByline(book)));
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
    link('HTML на английском (ZIP)', 'https://www.gutenberg.org/cache/epub/' + book.gutenberg + '/pg' + book.gutenberg + '-h.zip');
    link('Project Gutenberg ↗', url);
    link('Найти на Литрес', 'https://www.litres.ru/search/?q=' + encodeURIComponent(book.title + ' ' + book.author));
    actions.append(markButton(book, true));
    info.append(actions);
    bookDetails.replaceChildren(makeCover(book), info);
    details.showModal();
    return;
  }
  if (book.fadedPage) {
    const source = 'https://www.fadedpage.com/';
    for (const format of fileFormats(book)) {
      const extension = format === 'PDF' ? '-a5.pdf' : '.' + format.toLowerCase();
      link(format === 'HTML' ? 'Читать на английском (HTML)' : 'Скачать ' + format + ' на английском',
        source + 'link.php?file=' + encodeURIComponent(book.fadedPage + extension));
    }
    link('Faded Page ↗', source + 'showbook.php?pid=' + encodeURIComponent(book.fadedPage));
    actions.append(markButton(book, true));
    info.append(actions, element('p', 'hint', 'Английское издание из общественного достояния Канады. Доступность зависит от страны.'));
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
  shown = pageSize;
  if (selectedGenre === 'Все') quickGenres.scrollLeft = 0;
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

more.addEventListener('click', () => {
  if (!hasMoreLocal) return loadCatalog(nextOffset);
  shown += pageSize;
  render();
});

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function normalize(value) {
  return value.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();
}

function showPoem(book, title) {
  const info = element('div', 'info');
  const actions = element('div', 'actions');
  info.append(title, element('p', '', bookByline(book)));
  const text = element('p', '', book.poem);
  text.style.whiteSpace = 'pre-line';
  const xml = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const author = xml(book.author);
  const name = xml(book.title);
  const lines = book.poem.split('\n').map(line => line ? '<p>' + xml(line) + '</p>' : '<empty-line/>').join('');
  const fb2 = `<?xml version="1.0" encoding="UTF-8"?>
<FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0">
<description><title-info><genre>poetry</genre><author><nickname>${author}</nickname></author>
<book-title>${name}</book-title><lang>ru</lang></title-info>
<document-info><author><nickname>Go Read</nickname></author><date>2026</date>
<id>go-read-${name}</id><version>1.0</version></document-info></description>
<body><section><title><p>${name}</p></title>${lines}</section></body></FictionBook>`;
  const html = `<!doctype html><html lang="ru"><meta charset="utf-8"><title>${name}</title>
<body><h1>${name}</h1><p>${author}</p><p>${xml(book.poem).replaceAll('\n', '<br>')}</p></body></html>`;
  for (const format of fileFormats(book)) {
    const link = element('a', '', 'Скачать ' + format);
    const data = format === 'FB2' ? fb2 : html;
    link.href = 'data:application/octet-stream;charset=utf-8,' + encodeURIComponent(data);
    link.download = book.title + '.' + format.toLowerCase();
    actions.append(link);
  }
  actions.append(markButton(book, true));
  info.append(actions, text);
  bookDetails.replaceChildren(makeCover(book), info);
  details.showModal();
}

function openDetails(book) {
  const title = element('h2', '', book.title);
  title.id = 'book-title';
  if (book.poem) return showPoem(book, title);
  if (book.work || book.gutenberg || book.fadedPage) return showLibraryBook(book, title);
  const page = pageTitle(book).replaceAll(' ', '_');
  const source = element('a', 'source', 'Викитека ↗');
  source.href = 'https://ru.wikisource.org/wiki/' + encodeURIComponent(page);
  source.target = '_blank';
  source.rel = 'noopener';
  const actions = element('div', 'actions');
  if (/Android/i.test(navigator.userAgent)) {
    const open = element('a', 'open', 'Открыть в Go Read');
    open.href = 'goread://wikisource?title=' + encodeURIComponent(pageTitle(book));
    actions.append(open);
  }
  for (const format of fileFormats(book)) {
    const download = element('a', 'download', 'Скачать ' + format);
    download.href = 'https://ws-export.wmcloud.org/?' + new URLSearchParams({
      lang: 'ru', page, format: format === 'PDF' ? 'pdf-a5' : 'epub'
    });
    actions.append(download);
  }
  const info = element('div', 'info');
  info.append(title, element('p', '', bookByline(book)));
  if (book.description) info.append(element('p', '', book.description));
  actions.append(markButton(book, true));
  info.append(actions, source);
  bookDetails.replaceChildren(makeCover(book), info);
  if (!actions.querySelector(".open")) {
    info.append(element('p', 'hint', 'Откройте скачанный файл в Go Read через «Добавить».'));
  }
  details.showModal();
}

function localMatches() {
  const query = wordsOf(search.value);
  if (!query && !savedOnly) return [...catalogBooks];
  const writer = writers.get(query);
  const tokens = query.split(' ');
  return (savedOnly ? [...favorites.values()] : catalogBooks).filter((book) => {
    if (writer) return book.author === writer.author || (query === writer.surname && wordsOf(book.author).split(' ').at(-1) === query);
    if (authorSearch) return wordsOf(book.author).split(' ').at(-1) === query;
    const searchable = wordsOf([book.title, book.author].join(' '));
    return tokens.every((token) => searchable.includes(token));
  });
}

let browsing = false;
let candidates = [];
const shelves = document.querySelector('#shelves');
const browse = document.querySelector('#browse');

function bookCard(book) {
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
  const metadata = fileFormats(book).join(' · ');
  if (metadata) caption.append(element('span', 'file-info', metadata));
  caption.append(meta);
  button.append(visual, caption);
  article.append(button, markButton(book));
  return article;
}

function openCatalog(name = '') {
  browsing = true;
  collection = name;
  shown = pageSize;
  render();
  catalog.scrollIntoView({block:'start'});
}
browse.onclick = () => shelves.childElementCount ? openCatalog() : showCollection(false);

function renderShelves() {
  const used = new Set();
  for (const name of [popularCollection, 'На один вечер', 'Первая фантастика', 'На выходные', 'Сказки и легенды']) {
    const picks = catalogBooks.filter(book => !used.has(book) && collections[name](book)).slice(0, 4);
    if (!picks.length) continue;
    picks.forEach(book => used.add(book));
    const section = element('section');
    const header = element('header');
    const all = element('button', '', 'Смотреть все →');
    all.setAttribute('aria-label', 'Смотреть все — ' + name);
    all.onclick = () => openCatalog(name);
    header.append(element('h3', '', name), all);
    const row = element('div', 'results');
    row.append(...picks.map(bookCard));
    section.append(header, row);
    shelves.append(section);
  }
}

function render() {
  const matches = localMatches();
  saved.setAttribute('aria-pressed', String(savedOnly));
  const searching = Boolean(search.value.trim());
  filters.hidden = savedOnly;
  emptyTitle.textContent = savedOnly ? 'Здесь будут ваши книги' : 'Книги не найдены';
  emptyText.textContent = savedOnly ? 'Нажмите на закладку рядом с книгой, чтобы сохранить её в этом браузере.' : 'Попробуйте другое название или фамилию автора.';
  document.querySelector('#catalog-title').textContent = savedOnly ? 'Избранное' : searching ? 'Результаты' : 'Каталог';
  if (remote.length || library.length) {
    const localPages = new Set(matches.map(book => workKey(pageTitle(book))));
    matches.push(...remote.filter(book => !localPages.has(workKey(book.page))));
    const seen = new Set(matches.map(b => wordsOf(b.title) + '|' + wordsOf(b.author).split(' ').at(-1)));
    for (const book of library) {
      if (authorSearch && !book.authorMatch) continue;
      const key = wordsOf(book.title) + '|' + wordsOf(book.author).split(' ').at(-1);
      if (!seen.has(key)) matches.push(book);
      seen.add(key);
    }
  }
  if (!loading && libraryError && statusLine.hidden) {
    statusLine.hidden = false;
    statusLine.textContent = 'Open Library временно недоступна. Повторите поиск позже.';
  }
  const filtered = selectedGenre !== 'Все' || selectedForm || collection || lengthFilter || formats.length;
  const home = !browsing && !filtered && !searching && !savedOnly;
  shelves.replaceChildren();
  browse.hidden = savedOnly || searching;
  browse.textContent = home ? 'Весь каталог →' : '← Подборки';
  if (home) {
    document.querySelector('#catalog-title').textContent = 'Подборки';
    renderShelves();
  }
  candidates = matches;
  if (categoryDialog.open) updateCounts();
  const filteredBooks = matches.filter(matchesFilters);
  const visibleBooks = filteredBooks.slice(0, shown);
  hasMoreLocal = filteredBooks.length > shown;
  more.hidden = !hasMoreLocal && (loading || libraryLoading || nextOffset === undefined);
  more.textContent = !hasMoreLocal && !statusLine.hidden && nextOffset !== undefined ? 'Повторить поиск' : 'Показать ещё';
  results.replaceChildren(...(home ? [] : visibleBooks.map(bookCard)));
  if (home) more.hidden = true;
  if (loading || libraryLoading) {
    for (let i = 0; i < 4; i++) results.append(element('div', 'skeleton'));
  }
  const total = filteredBooks.length;
  count.textContent = filtered || searching || savedOnly ? total + ' ' + quantities[plural.select(total)] : '';

  if (filtered) {
    emptyTitle.textContent = 'Нет книг с такими фильтрами';
    emptyText.textContent = 'Снимите один из фильтров или сбросьте их все.';
  }
  document.querySelector('#reset').textContent = filtered ? 'Сбросить фильтры' : 'К подборкам';
  empty.hidden = loading || libraryLoading || visibleBooks.length !== 0 || (!filtered && !statusLine.hidden);
  showAppliedFilters();
  extraGenre.hidden = mainGenres.includes(selectedGenre);
  extraGenre.textContent = extraGenre.hidden ? '' : selectedGenre;
  for (const button of genreButtons) {
    button.setAttribute('aria-pressed', String(button.textContent === selectedGenre));
  }
}

const genreButtons = [];
function addGenreButton(container, genre) {
  const button = element('button', '', genre);
  button.type = 'button';
  button.addEventListener('click', () => {
    shown = pageSize;
    browsing = true;
    selectedGenre = button.textContent;
    if (categoryDialog.open) categoryDialog.close();
    render();
    const active = quickGenres.querySelector('[aria-pressed="true"]');
    active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  container.append(button);
  genreButtons.push(button);
  return button;
}

addGenreButton(quickGenres, 'Все');
const extraGenre = addGenreButton(quickGenres, '');
for (const genre of mainGenres.slice(1)) addGenreButton(quickGenres, genre);
const preferences = document.querySelector('#preferences');
const genreSelect = document.querySelector('#genre-select');
const formSelect = document.querySelector('#form-select');
formSelect.add(new Option('Любая форма', ''));
for (const form of literaryForms) formSelect.add(new Option(form, form));
function addGenreGroup(name, values) {
  const group = document.createElement('optgroup');
  group.label = name;
  for (const value of values) group.append(new Option(value, value));
  genreSelect.append(group);
}

const labels = ['Классика', ...literaryGenres.map(([label]) => label)]
  .filter(label => !literaryForms.includes(label) && !sections.includes(label));
genreSelect.add(new Option('Все разделы и жанры', 'Все'));
addGenreGroup('Разделы', sections);
addGenreGroup('Жанры', labels.sort((a, b) => a.localeCompare(b, 'ru')));

function addChoice(container, name, value, label, hint) {
  const option = element('label');
  const input = element('input', 'sr-only');
  input.type = name === 'format' ? 'checkbox' : 'radio';
  input.name = name;
  input.value = value;
  input.defaultChecked = !value;
  const caption = element('span', '', label);
  if (hint) caption.append(element('small', '', hint));
  caption.firstChild.after(element('b'));
  option.append(input, caption);
  document.getElementById(container).append(option);
}
addChoice('collection-options', 'collection', '', 'Все книги');
for (const name of Object.keys(collections)) addChoice('collection-options', 'collection', name, name);
addChoice('length-options', 'size', '', 'Любой');
addChoice('length-options', 'size', 'Короткие', 'Короткие', 'до 20 тыс. слов');
addChoice('length-options', 'size', 'Средние', 'Средние', '20–60 тыс. слов');
addChoice('length-options', 'size', 'Длинные', 'Длинные', 'от 60 тыс. слов');
for (const format of ['EPUB', 'FB2', 'HTML', 'PDF']) addChoice('format-options', 'format', format, format);

function showAppliedFilters() {
  const applied = document.querySelector('#applied');
  applied.replaceChildren();
  function chip(label, remove) {
    const button = element('button', '', label + ' ×');
    button.setAttribute('aria-label', 'Снять фильтр «' + label + '»');
    button.onclick = () => {
      shown = pageSize;
      remove();
      render();
    };
    applied.append(button);
  }
  if (selectedGenre !== 'Все') chip(selectedGenre, () => { selectedGenre = 'Все'; });
  if (selectedForm) chip(selectedForm, () => { selectedForm = ''; });
  if (collection) chip(collection, () => { collection = ''; });
  if (lengthFilter) chip(lengthFilter, () => { lengthFilter = ''; });
  for (const format of formats) chip(format, () => { formats = formats.filter(item => item !== format); });
}

function clearFilters() {
  shown = pageSize;
  selectedGenre = 'Все';
  selectedForm = '';
  collection = '';
  lengthFilter = '';
  formats = [];
  quickGenres.scrollLeft = 0;
}

function updateCounts() {
  const genre = genreSelect.value;
  const form = formSelect.value;
  const size = preferences.elements.size.value;
  const group = preferences.elements.collection.value;
  const files = Array.from(preferences.elements.format).filter(input => input.checked).map(input => input.value);
  const counts = {form:new Map(), genre:new Map(), size:new Map(), collection:new Map(), format:new Map()};
  function add(map, value) { map.set(value, (map.get(value) || 0) + 1); }
  let total = 0;
  // Each facet counts books matching every other facet.
  for (const book of candidates) {
    const genres = bookGenres(book);
    const types = fileFormats(book);
    const genreMatch = genre === 'Все' || genres.includes(genre);
    const formMatch = !form || book.forms.includes(form);
    const sizeMatch = !size || size === book.size;
    const groupMatch = !group || collections[group](book);
    const fileMatch = !files.length || files.some(file => types.includes(file));
    const classificationMatch = genreMatch && formMatch;
    if (sizeMatch && groupMatch && fileMatch) {
      if (classificationMatch) total++;
      if (formMatch) genres.forEach(value => add(counts.genre, value));
      if (genreMatch) book.forms.forEach(value => add(counts.form, value));
    }
    if (!classificationMatch) continue;
    if (groupMatch && fileMatch) {
      add(counts.size, '');
      if (book.size) add(counts.size, book.size);
    }
    if (sizeMatch && fileMatch) {
      add(counts.collection, '');
      for (const [name, test] of Object.entries(collections)) if (test(book)) add(counts.collection, name);
    }
    if (sizeMatch && groupMatch) types.forEach(type => add(counts.format, type));
  }
  const active = genre !== 'Все' || form || size || group || files.length || search.value.trim();
  for (const [select, totals] of [[genreSelect, counts.genre], [formSelect, counts.form]]) {
    for (const option of Array.from(select.options).slice(1)) {
      const n = totals.get(option.value) || 0;
      option.textContent = option.value + ' · ' + n;
      option.disabled = !n && !option.selected;
    }
  }
  for (const input of preferences.querySelectorAll('input')) {
    const n = counts[input.name].get(input.value) || 0;
    input.nextElementSibling.querySelector('b').textContent = input.value || active ? n : '';
    input.disabled = !n && !input.checked && !!input.value;
  }
  const submit = preferences.querySelector('[type=submit]');
  submit.textContent = active ? 'Показать · ' + total : 'Показать книги';
  submit.disabled = !total;
}
preferences.onchange = updateCounts;
preferences.onreset = () => setTimeout(updateCounts, 0);

function openCategories() {
  preferences.elements.collection.value = collection;
  preferences.elements.size.value = lengthFilter;
  genreSelect.value = selectedGenre;
  formSelect.value = selectedForm;
  for (const input of preferences.elements.format) input.checked = formats.includes(input.value);
  updateCounts();
  categoryDialog.showModal();
  categoryDialog.scrollTop = 0;
}

preferences.onsubmit = event => {
  event.preventDefault();
  shown = pageSize;
  browsing = true;
  const data = new FormData(preferences);
  collection = data.get('collection');
  selectedGenre = data.get('genre');
  selectedForm = data.get('literaryForm');
  lengthFilter = data.get('size');
  formats = data.getAll('format');
  categoryDialog.close();
  quickGenres.scrollLeft = 0;
  render();
  catalog.scrollIntoView({ block: 'start' });
};
document.querySelector('#categories').onclick = openCategories;
categoryDialog.addEventListener('click', event => {
  if (event.target !== categoryDialog) return;
  const rect = categoryDialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) categoryDialog.close();
});

document.querySelector('#search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  savedOnly = false;
  updateSearch(true);
  catalog.scrollIntoView({ block: 'start' });
});
search.addEventListener('input', () => updateSearch());
function showCollection(onlySaved) {
  browsing = false;
  savedOnly = onlySaved;
  search.value = '';
  clearFilters();
  updateSearch();
  catalog.scrollIntoView();
}
saved.addEventListener('click', () => showCollection(!savedOnly));
document.querySelector('.top-link').onclick = event => {
  event.preventDefault();
  showCollection(false);
};
document.querySelectorAll('.suggest button').forEach(button => {
  button.onclick = () => {
    search.value = button.textContent;
    document.querySelector('#search-form').requestSubmit();
  };
});
document.querySelector('#reset').addEventListener('click', () => {
  if (selectedGenre !== 'Все' || selectedForm || collection || lengthFilter || formats.length) {
    clearFilters();
    render();
    return;
  }
  savedOnly = false;
  search.value = '';
  clearFilters();
  updateSearch();
  search.focus();
});
search.value = new URLSearchParams(location.search).get('query') || '';
updateSearch(true);
loadWorks();
