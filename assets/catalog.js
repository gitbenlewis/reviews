'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const query = $('#query');
const topic = $('#topic');
const sort = $('#sort');
const suggestions = $('#suggestions');
const fileQuery = $('#file-query');
const fileType = $('#file-type');
const menu = $('#menu');
const topicButtons = all('[data-topic]');
const cards = all('#grid article');
const releases = all('.release');
const pages = all('main .view');
const originalTitle = document.title;
const dates = new Intl.DateTimeFormat('en', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'});

// Index both spellings of identifiers such as LUMEN-301, ATAC-seq and PD-L1.
function normalize(text) {
  return text.normalize('NFKD').toLowerCase().replace(/\p{M}|['’]/gu, '')
    .replace(/β/g, 'beta').replace(/α/g, 'alpha').replace(/[^a-z0-9]+/g, ' ').trim();
}

function tokens(text) {
  const joined = text.replace(/[-‐‑–−&.]/g, '');
  const words = new Set(normalize(text + ' ' + joined).split(' '));
  if (['kras', 'hras', 'nras'].some(gene => words.has(gene))) words.add('ras');
  return [...words];
}

function matches(words, text) {
  const terms = normalize(text.replace(/python\s*\+\s*rust/gi, 'PyO3')).split(' ');
  return terms.every(term => words.some(word =>
    term.length === 1 || term === 'ras' ? word === term : word.startsWith(term)));
}

const indexes = new Map();
const directory = new Map();
for (const card of cards) {
  const topics = topicButtons.filter(btn => card.dataset.topics.split(' ').includes(btn.dataset.topic));
  const terms = [card.querySelector('h2').textContent, card.querySelector('p').textContent,
    card.querySelector('.kind').textContent, card.dataset.terms, card.dataset.format,
    ...topics.map(btn => btn.textContent)];
  const words = tokens(terms.join(' '));
  const examples = card.querySelector('[data-languages]');
  const subjects = examples ? words.filter(w => !['r', 'python', 'rust', 'pyo3'].includes(w)) : words;
  indexes.set(card.querySelector('h2 a').getAttribute('href'), subjects);
  directory.set(card, examples ? [...words, ...tokens('code examples ' + examples.dataset.languages)] : words);
}
const files = new Map();
for (const row of releases) {
  const words = indexes.get(row.querySelector('h3 a').getAttribute('href'));
  for (const link of row.querySelectorAll('.file')) {
    const code = link.dataset.languages ? ' code examples ' + link.dataset.languages : '';
    files.set(link, [...words, ...tokens(link.title + ' ' + link.download + code)]);
  }
}

function saveState(params) {
  const url = new URL(location.href);
  url.search = '';
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
  }
  if (url.href !== location.href) history.replaceState(null, '', url);
}

function titleFirst(entries, term) {
  const title = normalize(term);
  const exact = title && entries.find(entry => normalize(entry.querySelector('h2 a, h3 a').textContent) === title);
  return exact ? [exact, ...entries.filter(entry => entry !== exact)] : entries;
}

function renderLibrary(save = true) {
  const term = query.value.trim();
  const by = sort.value;
  const sorted = by === 'recommended' ? titleFirst(cards, term) : cards.slice();
  if (by === 'az') {
    sorted.sort((a, b) => a.querySelector('h2').textContent.localeCompare(b.querySelector('h2').textContent, 'en'));
  } else if (by === 'added' || by === 'updated') {
    sorted.sort((a, b) => b.dataset[by].localeCompare(a.dataset[by]));
  }
  const grid = $('#grid');
  let count = 0;
  for (const [index, card] of sorted.entries()) {
    const selected = !topic.value || card.dataset.topics.split(' ').includes(topic.value);
    card.hidden = !selected || !matches(directory.get(card), term);
    if (!card.hidden) count++;
    const when = card.querySelector('time');
    when.hidden = !card.dataset[by] || (by !== 'added' && by !== 'updated');
    if (!when.hidden) {
      when.dateTime = card.dataset[by];
      when.textContent = (by === 'added' ? 'Added ' : 'Updated ') + dates.format(new Date(when.dateTime));
    }
    if (grid.children[index] !== card) grid.insertBefore(card, grid.children[index]);
  }
  for (const button of topicButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.topic === topic.value));
  }
  $('#result-count').textContent = count + (count === 1 ? ' result' : ' results');
  $('#empty').hidden = count > 0;
  $('#reset').hidden = !count || (!term && !topic.value);
  if (save) saveState({q: term, topic: topic.value, sort: by === 'recommended' ? '' : by});
}

function renderFiles(save = true) {
  // A language alone selects runnable examples. A chapter title can match every file.
  const term = fileQuery.value.trim();
  const languageOnly = /^(?:rust|r|python(?:\s*\+\s*rust)?|pyo3)$/i.test(term);
  let count = 0;
  const list = $('#releases');
  for (const [index, row] of titleFirst(releases, term).entries()) {
    if (list.children[index] !== row) list.insertBefore(row, list.children[index]);
    let found = false;
    for (const link of row.querySelectorAll('.file')) {
      const selected = !fileType.value || fileType.value === link.dataset.kind;
      const words = languageOnly ? tokens(link.dataset.languages || '') : files.get(link);
      link.hidden = !selected || !matches(words, term);
      if (!link.hidden) {
        found = true;
        count++;
      }
    }
    row.hidden = !found;
  }
  $('#file-count').textContent = count + (count === 1 ? ' file' : ' files');
  $('#no-files').hidden = count > 0;
  $('#clear-files').hidden = !count || (!fileQuery.value.trim() && !fileType.value);
  if (save) saveState({q: fileQuery.value.trim(), type: fileType.value});
}

for (const button of topicButtons) {
  button.onclick = () => {
    topic.value = button.dataset.topic;
    renderLibrary();
  };
}
topic.onchange = sort.onchange = () => renderLibrary();
fileType.onchange = fileQuery.oninput = () => renderFiles();
$('#reset').onclick = $('#empty button').onclick = () => {
  query.value = topic.value = '';
  renderLibrary();
  query.focus();
  suggestions.hidden = true;
};
$('#clear-files').onclick = $('#no-files button').onclick = () => {
  fileQuery.value = fileType.value = '';
  renderFiles();
  fileQuery.focus();
};

function suggest() {
  const term = normalize(query.value);
  const examples = ['KRAS', 'ATAC-seq', 'Rust', 'Python + Rust', 'PyO3', 'Immunology', 'Epilepsy', 'LUMEN-301', 'TP53', 'KIT', 'RNA-seq',
    'Parkinson’s', 'CellOracle', 'ctDNA', 'CDISC', 'AML', 'Hematology', 'PD-L1', 'MDS'];
  const candidates = examples.filter(name =>
    normalize(name).startsWith(term) && normalize(name) !== term &&
    cards.some(card => !card.hidden && matches(directory.get(card), name))).slice(0, 5);
  suggestions.replaceChildren();
  suggestions.hidden = candidates.length === 0;
  if (suggestions.hidden) return;
  const label = document.createElement('span');
  label.textContent = 'Suggested searches';
  suggestions.append(label);
  for (const name of candidates) {
    const suggestion = document.createElement('button');
    suggestion.type = 'button';
    suggestion.textContent = name;
    suggestion.onclick = () => {
      query.value = name;
      query.focus();
      suggestions.hidden = true;
      renderLibrary();
    };
    suggestions.append(suggestion);
  }
}
query.onfocus = suggest;
query.oninput = () => {
  renderLibrary();
  suggest();
};
const search = $('#catalog .search');
search.addEventListener('focusout', event => {
  // Safari can move focus to the page before a suggestion's click fires.
  if (event.relatedTarget && !search.contains(event.relatedTarget)) suggestions.hidden = true;
});
search.addEventListener('keydown', event => {
  if (event.key === 'Enter' && event.target === query) suggestions.hidden = true;
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  if (suggestions.hidden) suggest();
  const options = [query, ...suggestions.querySelectorAll('button')];
  if (options.length < 2) return;
  event.preventDefault();
  const move = event.key === 'ArrowDown' ? 1 : -1;
  options[(options.indexOf(event.target) + move + options.length) % options.length].focus();
});
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.firstChild.textContent = open ? 'Close ' : 'Menu ';
}
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('pointerdown', event => {
  if (!search.contains(event.target)) suggestions.hidden = true;
  if (!$('header').contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  if (event.key === 'Escape') {
    if (!suggestions.hidden) {
      event.preventDefault();
      query.focus();
      suggestions.hidden = true;
    } else if (menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  }
  if (event.key === '/' && !event.target.matches('input, select, textarea, [contenteditable]')) {
    const box = $('.view:not([hidden]) input[type=search]');
    if (box) {
      event.preventDefault();
      box.focus();
      box.select();
    }
  }
});

function choose(select, value) {
  select.value = value || '';
  if (select.selectedIndex < 0) select.selectedIndex = 0;
}

function showPage(focus) {
  const target = document.getElementById(location.hash.slice(1));
  const page = target?.closest('.view') || $('#catalog');
  const params = new URLSearchParams(location.search);
  setMenu(false);
  suggestions.hidden = true;
  for (const view of pages) view.hidden = view !== page;
  for (const link of all('#nav a')) {
    if (link.hash === '#' + page.id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (page.id === 'catalog') {
    query.value = params.get('q') || '';
    choose(topic, params.get('topic'));
    choose(sort, params.get('sort'));
    renderLibrary(false);
  } else if (page.id === 'downloads') {
    fileQuery.value = params.get('q') || '';
    choose(fileType, params.get('type'));
    renderFiles(false);
  }
  const heading = page.querySelector('.intro [tabindex]');
  document.title = page.id === 'catalog' ? originalTitle : heading.textContent + ' · ' + originalTitle;
  if (focus) {
    (target === $('#methodology') ? target : heading).focus({preventScroll: true});
    if (target === $('#methodology')) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }
}

// Use real anchors as a no-script fallback. History keeps each view's search on Back.
for (const link of all('a[href^="#"]')) {
  link.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.hash === '#top' || link.hash === '#main') {
      if (link.hash === '#top') $('.brand').focus();
      else $('#main').focus();
      window.scrollTo(0, 0);
      return;
    }
    const url = new URL(location.href);
    url.search = '';
    url.hash = link.hash === '#catalog' ? '' : link.hash;
    if (url.href !== location.href) history.pushState(null, '', url);
    showPage(true);
  });
}
if (location.protocol === 'file:') {
  for (const link of all('main a[href]')) {
    if (link.protocol === 'file:' && link.pathname.endsWith('/')) link.pathname += 'index.html';
  }
}
window.addEventListener('popstate', () => showPage(false));
window.addEventListener('pageshow', event => {
  if (event.persisted) showPage(false);
});
showPage(false);
for (const control of all('.enhanced')) control.classList.remove('enhanced');
