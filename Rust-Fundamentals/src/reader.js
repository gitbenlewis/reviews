'use strict';

const one = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const downloads = JSON.parse(one('#downloads').textContent);
const input = one('#input-case');
const diagnostic = one('#diagnostic');
const menu = one('#nav');
const menuButton = one('#contents');
const finder = one('#finder');
const query = one('#query');
const routes = all('[data-topic]');
const navLinks = all('#nav > a');
const choices = all('[data-case]');
const pairs = all('[data-fix]');
const original = 'damaged';
let toastTimer;
// Prefixes, diagnostic pairs and borrow examples have different heights.
// Restore the named section after updating its contents.
history.scrollRestoration = 'manual';

function notice(text) {
  const toast = one('#toast');
  toast.textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.textContent = ''; }, 2300);
}

for (const button of all('[data-file]')) {
  button.addEventListener('click', () => {
    const {name, data} = downloads[button.dataset.file];
    const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
    const type = name.endsWith('pdf') ? 'application/pdf' : 'application/zip';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytes], {type}));
    a.download = name;
    a.hidden = true;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  });
}

for (const button of all('[data-copy]')) {
  button.addEventListener('click', async () => {
    const code = one('pre code', button.closest('.codebox'));
    try {
      await navigator.clipboard.writeText(code.textContent);
      notice('Code copied');
    } catch {
      window.getSelection().selectAllChildren(code);
      notice('Code selected. Use Copy to save it.');
    }
  });
}

function showMenu(open) {
  menu.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  if (open) {
    const active = one('a[aria-current]', menu) || navLinks[0];
    active.focus({preventScroll:true});
    active.scrollIntoView({block:'nearest'});
  }
}
menuButton.addEventListener('click', () => showMenu(!menu.classList.contains('open')));
document.addEventListener('click', e => {
  if (!menu.classList.contains('open') || menuButton.contains(e.target)) return;
  const link = e.target.closest('#nav a');
  if (link) {
    const section = document.getElementById(link.hash.slice(1));
    showMenu(false);
    section.tabIndex = -1;
    section.focus({preventScroll:true});
  } else if (!menu.contains(e.target)) showMenu(false);
});
document.addEventListener('focusin', e => {
  if (!menu.contains(e.target) && !menuButton.contains(e.target)) showMenu(false);
});

function showCase(key) {
  input.value = choices.some(c => c.dataset.case === key) ? key : original;
  for (const elem of choices) elem.hidden = elem.dataset.case !== input.value;
  one('#counter').firstChild.textContent = input.value === 'samples' ? 'Damage line 2 ' : 'Compare intact file ';
}

function showOrder(key) {
  const order = key === 'after' ? 'after' : 'before';
  for (const side of all('[data-state]')) side.hidden = side.dataset.state !== order;
  for (const btn of all('[data-order]')) btn.setAttribute('aria-pressed', String(btn.dataset.order === order));
}

function showFix(key) {
  diagnostic.value = pairs.some(c => c.dataset.fix === key) ? key : 'E0502';
  for (const elem of pairs) elem.hidden = elem.dataset.fix !== diagnostic.value;
}

function setActive() {
  let active = 'stream';
  const threshold = one('.mast').getBoundingClientRect().height + Math.min(130, innerHeight * .27);
  for (const section of routes) {
    if (section.getBoundingClientRect().top > threshold) break;
    active = section.dataset.topic;
  }
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) active = 'sources';
  for (const a of navLinks) {
    const current = a.hash === '#' + active;
    if (current && !a.hasAttribute('aria-current')) {
      a.setAttribute('aria-current', 'location');
      if (menu.getClientRects().length && !menu.classList.contains('open')) {
        if (a.offsetTop + a.offsetHeight > menu.scrollTop + menu.clientHeight) menu.scrollTop = a.offsetTop - menu.clientHeight + a.offsetHeight;
        if (a.offsetTop < menu.scrollTop) menu.scrollTop = a.offsetTop;
      }
    } else if (!current) a.removeAttribute('aria-current');
  }
}

function remember(section, key) {
  if (location.hash !== '#' + section + '/' + key) {
    history.pushState(null, '', '#' + section + '/' + key);
  }
}

function readLocation() {
  const [section, key] = location.hash.slice(1).split('/');
  if (section === 'stream' || !section || section === 'top') showCase(key);
  if (section === 'last-use' || section === 'borrowing') showOrder(key);
  if (section === 'diagnostics') showFix(key);
  if (section.startsWith('ref-')) one('#source-list').open = true;
  const target = document.getElementById(section);
  if (target) target.scrollIntoView({block:'start'});
  else if (!section) window.scrollTo(0, 0);
  setActive();
}

input.addEventListener('change', () => {
  showCase(input.value);
  remember('stream', input.value);
});
one('#counter').addEventListener('click', () => {
  showCase(input.value === 'samples' ? original : 'samples');
  remember('stream', input.value);
});
for (const button of all('[data-order]')) {
  button.addEventListener('click', () => {
    showOrder(button.dataset.order);
    remember('last-use', button.dataset.order);
  });
}
diagnostic.addEventListener('change', () => {
  showFix(diagnostic.value);
  remember('diagnostics', diagnostic.value);
});

const searchIndex = [
  ...choices.map(c => ({
    title: input.querySelector('option[value="' + c.dataset.case + '"]').textContent,
    href: '#stream/' + c.dataset.case, topic: 'Manifest comparison', text: c.textContent
  })),
  ...routes.map(s => ({
    title: one('h2', s).textContent, href: '#' + s.id, topic: 'Review',
    text: s.id === 'diagnostics' ? one('.lead', s).textContent : s.textContent
  })),
  ...pairs.map(c => ({
    title: c.dataset.fix + ' · ' + one('h3', c).textContent,
    href: '#diagnostics/' + c.dataset.fix, topic: 'Compiler comparison', text: c.textContent
  })),
];

function search() {
  const term = query.value.toLowerCase().trim();
  const target = one('#matches');
  const words = term.split(/\s+/);
  const hits = term ? searchIndex.filter(item => {
    const text = (item.title + ' ' + item.text).toLowerCase();
    return words.every(word => text.includes(word));
  }).sort((a, b) => Number(b.title.toLowerCase().includes(term)) - Number(a.title.toLowerCase().includes(term))) :
    searchIndex.filter(i => i.topic === 'Review');
  const status = one('#match-count');
  status.textContent = !term ? 'Browse sections' : hits.length ? hits.length + (hits.length === 1 ? ' match' : ' matches') : 'No matches. Try a method name or an error code.';
  target.replaceChildren();
  for (const hit of hits) {
    const link = document.createElement('a');
    link.href = hit.href;
    const topic = document.createElement('small');
    topic.textContent = hit.topic;
    link.append(topic, hit.title);
    link.addEventListener('click', () => {
      finder.close();
      const target = document.getElementById(hit.href.slice(1).split('/')[0]);
      if (location.hash === hit.href) {
        target.scrollIntoView();
        readLocation();
      }
      target.tabIndex = -1;
      target.focus({preventScroll:true});
    });
    target.append(link);
  }
  target.scrollTop = 0;
}

function openSearch() {
  showMenu(false);
  query.value = '';
  search();
  finder.showModal();
  query.focus();
}
one('#search-open').addEventListener('click', openSearch);
one('#dismiss').addEventListener('click', () => finder.close());
query.addEventListener('input', search);
query.addEventListener('keydown', e => {
  const first = one('#matches a');
  if (e.key === 'Enter' && first) first.click();
  if (e.key === 'ArrowDown' && first) { e.preventDefault(); first.focus(); }
});
finder.addEventListener('click', e => {
  if (e.target !== finder) return;
  const box = finder.getBoundingClientRect();
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) finder.close();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && finder.open) {
    e.preventDefault();
    finder.close();
    return;
  }
  if (e.key === 'Escape' && menu.classList.contains('open')) {
    showMenu(false);
    menuButton.focus();
  }
  if (e.key === '/' && !finder.open && !e.ctrlKey && !e.altKey && !e.metaKey &&
      !e.target.closest('input, select, textarea, [contenteditable]')) {
    e.preventDefault();
    openSearch();
  }
});
let updating = false;
window.addEventListener('scroll', () => {
  if (!updating) {
    updating = true;
    requestAnimationFrame(() => { updating = false; setActive(); });
  }
}, {passive:true});
window.addEventListener('resize', setActive);
window.addEventListener('hashchange', readLocation);
showCase(original);
showOrder('before');
showFix('E0502');
readLocation();
