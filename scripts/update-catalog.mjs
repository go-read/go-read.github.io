import { readFile, writeFile, rename } from 'node:fs/promises';
import genres from '../genres.js';

const file = new URL('../works.json', import.meta.url);
const previous = JSON.parse(await readFile(file, 'utf8'));
const works = new Map(previous.map(work => [genres.workKey(work.title), work]));

function include({title, wordcount}, category) {
  if (!genres.wikiCategories.includes(category)) return;
  if (!/^.+ \([\p{L}][^()]*\)$/u.test(title) || /[/:]|\((ДО|ВТ|переводы)\)|(?:часть|глава|том) \d/i.test(title)) return;
  const key = genres.workKey(title);
  const work = works.get(key) || { title, categories: [] };
  if (!work.categories.includes(category)) work.categories.push(category);
  // Short index pages of multipart books do not describe their full length.
  if (work.title === title && Number.isInteger(wordcount) && wordcount > 0) {
    const minimum = /романы|повести|пьесы/i.test(category) ? 4000 : 300;
    if (wordcount >= minimum) work.words = wordcount;
    else delete work.words;
  }
  works.set(key, work);
}

async function query(params) {
  for (let attempt = 0; attempt < 4; attempt++) {
    await new Promise(resolve => setTimeout(resolve, attempt ? 5000 * attempt : 1100));
    const url = 'https://ru.wikisource.org/w/api.php?' + new URLSearchParams(params);
    const response = await fetch(url, {
      headers: {'User-Agent': 'GoReadCatalog/1.0 (https://github.com/go-read/go-read.github.io/issues)'},
      signal: AbortSignal.timeout(45000)
    });
    if (response.status === 429 || response.status >= 500) continue;
    if (!response.ok) throw Error('Wikisource HTTP ' + response.status);
    const data = await response.json();
    if (data.error?.code === 'maxlag' || /too busy|try again later/i.test(data.error?.info || '')) {
      console.warn('Retrying', params.srsearch, data.error.info);
      continue;
    }
    if (!Array.isArray(data.query?.search)) throw Error(data.error?.info || 'Invalid API response');
    return data;
  }
  throw Error('Wikisource unavailable');
}

if (process.argv[2]) {
  // Bootstrap from category listings when the API is unavailable locally.
  for (const row of JSON.parse(await readFile(process.argv[2], 'utf8'))) include(row, row.category);
} else {
  const seen = new Set();
  for (const category of genres.wikiCategories) {
    let cursor = {};
    // Refresh the newest works first and retain the archive across runs.
    for (let batch = 0; batch < 4; batch++) {
      const data = await query({
        action: 'query', format: 'json', formatversion: 2, maxlag: 5, list: 'search',
        srnamespace: 0, srsearch: 'incategory:"' + category + '"', srlimit: 500,
        srprop: 'wordcount', srsort: 'create_timestamp_desc', ...cursor
      });
      for (const row of data.query.search) {
        include(row, category);
        if (works.has(genres.workKey(row.title))) seen.add(row.title);
      }
      if (!data.continue) break;
      cursor = data.continue;
    }
  }
  if (seen.size < 100) throw Error('Too few literary works returned, keeping previous snapshot');
}
const sorted = [...works.values()].sort((a,b) => a.title.localeCompare(b.title, 'ru'));
if (sorted.length < Math.max(100, previous.length)) throw Error('Incomplete catalog');
await writeFile(new URL('works.json.tmp', file), JSON.stringify(sorted, null, 1) + '\n');
await rename(new URL('works.json.tmp', file), file);
console.log(sorted.length, 'works');
