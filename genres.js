// Put more specific genres before literary forms when choosing the card label.
const literaryGenres = [
  ['Антиутопии', ['Антиутопии'], ['dystopias', 'dystopian fiction', 'fiction dystopian']],
  ['Научные труды', ['Научные труды'], []],
  ['Научно-популярная литература', ['Научно-популярная литература'], ['popular science', 'science popular works']],
  ['Научная фантастика', ['Научно-фантастические романы', 'Научно-фантастические рассказы'], ['science fiction', 'fiction science fiction']],
  ['Детективы', ['Детективы', 'Детективные романы'], ['detective and mystery stories', 'detective and mystery fiction', 'mystery fiction', 'fiction mystery detective']],
  ['Фэнтези', ['Фэнтези'], ['fantasy fiction', 'fiction fantasy']],
  ['Фантастика', ['Фантастические романы', 'Фантастические рассказы'], []],
  ['Историческая проза', ['Исторические романы', 'Исторические повести'], ['historical fiction', 'fiction historical']],
  ['Приключения', ['Приключенческие романы', 'Приключенческие повести'], ['adventure stories', 'adventure fiction', 'fiction action adventure']],
  ['Сказки и фольклор', ['Сказки', 'Басни', 'Былины', 'Легенды'], ['fairy tales', 'fables', 'folklore', 'fiction fairy tales folk tales legends mythology']],
  ['Мистика', ['Мистические рассказы'], ['supernatural fiction', 'ghost stories']],
  ['Ужасы', ['Литература ужасов'], ['horror fiction', 'fiction horror']],
  ['Сатира', ['Сатира', 'Сатирические романы'], ['satire', 'satirical fiction']],
  ['Юмор', ['Юмористические рассказы'], ['humorous fiction', 'fiction humorous']],
  ['Психологическая проза', ['Психологические романы'], ['psychological fiction']],
  ['Любовная проза', ['Любовные романы'], ['romance fiction', 'fiction romance']],
  ['Комедия', ['Комедии'], ['comedies']],
  ['Трагедия', ['Трагедии'], ['tragedies']],
  ['Драма', ['Драмы'], []],
  ['Поэзия', ['Стихотворения', 'Поэмы', 'Баллады', 'Сонеты'], ['poetry', 'poems']],
  ['Пьесы', ['Пьесы', 'Комедии', 'Трагедии', 'Драмы'], ['plays', 'drama']],
  ['Рассказы', ['Рассказы', 'Новеллы'], ['short stories', 'fiction short stories']],
  ['Повести', ['Повести'], ['novellas']],
  ['Романы', ['Романы'], ['novels']]
];
const wikiCategories = literaryGenres.flatMap(([, categories]) => categories);

function workKey(page) {
  return page.toLowerCase().replaceAll('ё', 'е').replace(/;[^()]*\)$/, ')').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

if (typeof module !== 'undefined') module.exports = { wikiCategories, workKey };
