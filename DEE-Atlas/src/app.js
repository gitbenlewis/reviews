const D = JSON.parse(document.querySelector('#data').textContent);
const $ = (selector, el = document) => el.querySelector(selector);
const main = $('#main');
const byId = rows => Object.fromEntries(rows.map(row => [row.id, row]));
const sources = byId(D.sources);
const numbers = Object.fromEntries(D.sources.map((s, i) => [s.id, i + 1]));
const facts = byId(D.facts);
const value = id => facts[id].value;
const percent = (a, b) => (100 * value(a) / value(b)).toFixed(1);
const esc = v => String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const copy = s => esc(s).replace(/\*([^*]+)\*/g, '<i>$1</i>');
const words = s => s.trim().split(/\s+/);
const cite = refs => `<span class="cites">${[...new Set(words(refs))].map(id =>
  `<a class="cite" href="#source-${numbers[id]}" data-source="${id}" title="${esc(sources[id].author+' · '+sources[id].title)}" aria-label="Source ${numbers[id]}, ${esc(sources[id].author)}">[${numbers[id]}]</a>`).join(' ')}</span>`;
const arrow = '<span aria-hidden="true">↗</span>';
const go = (route, label, style = '') => `<a class="btn ${style}" href="#${route}">${label}<span aria-hidden="true">→</span></a>`;
const link = (route, label) => `<a class="link" href="#${route}">${label} <span aria-hidden="true">→</span></a>`;
const tabs = (route, selected, list, label) => `<nav class="switch" aria-label="${label}">${list.map(([id, text]) =>
  `<a href="#${route}/${id}" ${id === selected ? 'aria-current="true"' : ''}>${text}</a>`).join('')}</nav>`;
const note = (label, text, refs = '') => `<div class="note"><b>${label}</b><p>${copy(text)} ${refs ? cite(refs) : ''}</p></div>`;
const titleBlock = (trail, title, intro) => `<div class="pagehead"><div class="crumb"><a href="#home">Atlas</a> / ${trail}</div><h1>${copy(title)}</h1><p class="lead">${copy(intro)}</p></div>`;
const section = (tag, title, right = '') => `<div class="sectionhead"><div><p class="kicker">${tag}</p><h2>${title}</h2></div>${right}</div>`;
function reference(s, inDialog = false) {
  const anchor = inDialog ? '' : ` id="source-${numbers[s.id]}"`;
  return `<div class="reference"${anchor}><small>[${numbers[s.id]}] · ${esc(s.kind)} · ${s.year}</small>
    <h3>${esc(s.title)}</h3><p>${esc(s.author)} · ${esc(s.venue)}</p><p>${esc(s.locator)}</p>
    ${s.correction ? `<p>Published correction ${cite(s.correction)}</p>` : ''}
    <a href="${esc(s.url)}" class="link" target="_blank" rel="noopener">Open public source ${arrow}</a>
    ${s.doi ? `<a class="doi" target="_blank" rel="noopener" href="https://doi.org/${esc(s.doi)}">DOI ${esc(s.doi)}</a>` : ''}</div>`;
}
const sourceDialog = $('#source');
let focusReturn, previousRef;
function showSource(id, opener) {
  if (!sourceDialog.open) {
    focusReturn = opener;
    previousRef = '';
  }
  $('#sourceBody').innerHTML = `<div class="dialogbar"><h2 id="sourceTitle">Source details</h2>
    <button data-action="close" aria-label="Close citation">×</button></div>${reference(sources[id], true)}
    ${previousRef ? `<button class="textbtn" data-source="${previousRef}">← Original citation</button>` : ''}`;
  if (!sourceDialog.open) sourceDialog.showModal();
  previousRef = sources[id].correction ? id : '';
  sourceDialog.scrollTop = 0;
  $('[data-action="close"]', sourceDialog).focus({preventScroll: true});
}
sourceDialog.onclose = () => {
  if (sourceDialog.open) return;
  $('#sourceBody').replaceChildren();
  if (document.activeElement === document.body) focusReturn?.focus({preventScroll: true});
};
function saveFile(name) {
  const bin = atob(D.downloads[name]);
  const mime = name.endsWith('.pdf') ? 'application/pdf' : name.endsWith('.zip') ? 'application/zip' : 'text/csv';
  const file = new Blob([Uint8Array.from(bin, c => c.charCodeAt(0))], {type: mime});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
const menu = $('.menu');
function closeMenu() {
  $('header').classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
}
document.addEventListener('click', event => {
  const el = event.target.closest('a, button');
  if (!el) return;
  const data = el.dataset;
  if (data.source) {
    event.preventDefault();
    showSource(data.source, el);
  } else if (data.action === 'menu') {
    menu.setAttribute('aria-expanded', $('header').classList.toggle('open'));
  } else if (data.action === 'close') el.closest('dialog').close();
  else if (data.action === 'search') openSearch();
  else if (data.action === 'print') window.print();
  else if (data.download) saveFile(data.download);
  else if (el.matches('a[href^="#"]')) {
    closeMenu();
    if ($('#search').open) $('#search').close();
    if (el.hash === '#main') {
      event.preventDefault();
      main.focus();
    } else if (el.hash === location.hash) {
      event.preventDefault();
      render();
    }
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('header').classList.contains('open')) {
    closeMenu();
    menu.focus();
  }
  if (event.key === '/' && !event.altKey && !event.ctrlKey && !event.metaKey &&
      !event.target.matches('input, textarea, select') && !$('dialog[open]')) {
    event.preventDefault();
    openSearch();
  }
});
