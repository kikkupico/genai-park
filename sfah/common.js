/* Shared helpers for "You are the model". Each page sets <body data-page="…">. */
const NS = 'http://www.w3.org/2000/svg';
const $ = id => document.getElementById(id);
const CSSV = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const ACC = CSSV('--acc'), INK = CSSV('--ink'), INK2 = CSSV('--ink2'), INK3 = CSSV('--ink3'),
      COOL = CSSV('--cool'), RULE = CSSV('--rule'), OK = CSSV('--ok'), ACC_SOFT = CSSV('--acc-soft');

function el(tag, a = {}, p) { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
function tx(p, x, y, s, a = {}) { const t = el('text', { x, y, 'font-size': 14, fill: INK, ...a }, p); t.textContent = s; return t; }
function h(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const log2 = Math.log2;

/* A row of bars with labels; returns setters. First bar is accented unless opts.accent says otherwise. */
function bars(svg, labels, base, opts = {}) {
  const W = +(svg.getAttribute('viewBox') || '0 0 640 200').split(' ')[2], n = labels.length, slot = (W - 40) / n, bw = Math.min(60, slot * .62);
  el('line', { x1: 10, x2: W - 10, y1: base, y2: base, stroke: INK, 'stroke-width': 1.5 }, svg);
  const acc = opts.accent ?? 0;
  return labels.map((l, i) => {
    const x = 20 + i * slot + (slot - bw) / 2;
    const r = el('rect', { x, y: base, width: bw, height: 0, fill: i === acc ? ACC : INK3, rx: 2, style: 'transition:all .35s' }, svg);
    const v = tx(svg, x + bw / 2, base - 6, '', { 'text-anchor': 'middle', 'font-size': 13, fill: INK2, 'font-family': 'IBM Plex Mono', style: 'transition:all .35s' });
    tx(svg, x + bw / 2, base + 22, l, { 'text-anchor': 'middle', 'font-size': 15, fill: INK });
    return {
      rect: r,
      set(p, max) { const hh = Math.max(1, p / max * (base - 30)); r.setAttribute('y', base - hh); r.setAttribute('height', hh); v.setAttribute('y', base - hh - 6); v.textContent = p >= .005 ? Math.round(p * 100) + '%' : '<1%'; },
      color(c) { r.setAttribute('fill', c); }
    };
  });
}

/* The reader's own "model card": what they did on each page, kept in localStorage. */
const CARD_KEY = 'you-are-the-model-card';
const Card = {
  all() { try { return JSON.parse(localStorage.getItem(CARD_KEY)) || {}; } catch { return {}; } },
  set(k, v) { const c = Card.all(); c[k] = v; try { localStorage.setItem(CARD_KEY, JSON.stringify(c)); } catch {} },
  get(k) { return Card.all()[k]; },
  clear() { try { localStorage.removeItem(CARD_KEY); } catch {} }
};

/* Site bar + pager */
const PAGES = [
  ['index', 'index.html', '', 'Start'],
  ['guess', 'guess.html', '01', 'Guess'],
  ['look', 'look.html', '02', 'Look'],
  ['place', 'place.html', '03', 'Place'],
  ['correct', 'correct.html', '04', 'Correct'],
  ['grow', 'grow.html', '05', 'Grow'],
  ['together', 'together.html', '', 'All together'],
];
(function chrome() {
  const page = document.body.dataset.page;
  const bar = h('nav', 'bar'); bar.setAttribute('aria-label', 'Pages');
  const w = h('div', 'wrap'); bar.appendChild(w);
  const home = h('a', 'home'); home.href = 'index.html'; home.innerHTML = 'You are the <em>model</em>'; w.appendChild(home);
  PAGES.slice(1).forEach(([id, href, n, name]) => {
    const a = h('a', id === page ? 'on' : ''); a.href = href;
    a.innerHTML = (n ? `<i>${n}</i>` : '') + name;
    if (id === page) a.setAttribute('aria-current', 'page');
    w.appendChild(a);
  });
  document.body.prepend(bar);

  const i = PAGES.findIndex(p => p[0] === page);
  const slot = document.getElementById('pager');
  if (slot && i >= 0) {
    const wrap = h('div', 'wrap'); const g = h('nav', 'pager'); g.setAttribute('aria-label', 'Previous and next');
    if (i > 0) { const a = h('a'); a.href = PAGES[i - 1][1]; a.innerHTML = `<small>← Back</small><b>${PAGES[i - 1][2] ? PAGES[i - 1][2] + ' ' : ''}${PAGES[i - 1][3]}</b>`; g.appendChild(a); }
    if (i < PAGES.length - 1) { const a = h('a', 'next'); a.href = PAGES[i + 1][1]; a.innerHTML = `<small>Next move →</small><b>${PAGES[i + 1][2] ? PAGES[i + 1][2] + ' ' : ''}${PAGES[i + 1][3]}</b>`; g.appendChild(a); }
    wrap.appendChild(g); slot.replaceWith(wrap);
  }
})();

/* One-click quiz buttons. opts: list of strings; right: the correct one; cb(ok, choice) */
function quiz(container, opts, right, cb) {
  const box = typeof container === 'string' ? $(container) : container;
  opts.forEach(w => {
    const b = h('button', 'btn', w); b.type = 'button';
    b.addEventListener('click', () => {
      box.querySelectorAll('.btn').forEach(x => x.classList.remove('right', 'wrong'));
      b.classList.add(w === right ? 'right' : 'wrong'); cb(w === right, w);
    });
    box.appendChild(b);
  });
}

/* Ledger of papers vs moves */
const MOVES = ['Guess', 'Look', 'Place', 'Correct', 'Grow'], MOVE_IDS = ['guess', 'look', 'place', 'correct', 'grow'];
const LEDGER = [
  [1948, 'A Mathematical Theory of Communication', 0, [1]],
  [1950, 'Computing Machinery and Intelligence', 3, []],
  [1951, 'Prediction and Entropy of Printed English', 0, [1]],
  [1958, 'The Perceptron: A Probabilistic Model for Information Storage…', 3, []],
  [1966, 'ELIZA — A Computer Program for the Study of Natural Language…', -1, []],
  [1986, 'Learning representations by back-propagating errors', 3, [2]],
  [1989, 'A Tutorial on Hidden Markov Models…', 0, [1]],
  [1990, 'Finding Structure in Time', 1, [2]],
  [1997, 'Long Short-Term Memory', 1, []],
  [2000, 'A Neural Probabilistic Language Model', 2, [0]],
  [2012, 'ImageNet Classification with Deep Convolutional Neural Networks', 4, [2]],
  [2013, 'Efficient Estimation of Word Representations in Vector Space', 2, []],
  [2013, 'Auto-Encoding Variational Bayes', 2, [0]],
  [2014, 'Generative Adversarial Nets', 0, [3]],
  [2014, 'Neural Machine Translation by Jointly Learning to Align and Translate', 1, []],
  [2017, 'Attention Is All You Need', 1, [2, 4]],
  [2018, 'Improving Language Understanding by Generative Pre-Training', 0, [4]],
  [2020, 'Scaling Laws for Neural Language Models', 4, []],
  [2020, 'Language Models are Few-Shot Learners', 4, [1]],
  [2020, 'Denoising Diffusion Probabilistic Models', 0, []],
  [2020, 'Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks', 1, [2]],
  [2021, 'Classifier-Free Diffusion Guidance', 3, []],
  [2022, 'Training language models to follow instructions with human feedback', 3, []],
  [2022, 'Training Compute-Optimal Large Language Models', 4, []],
  [2022, 'Chain-of-Thought Prompting Elicits Reasoning in Large Language Models', 1, [4]],
  [2023, 'The Curse of Recursion: Training on Generated Data Makes Models Forget', 3, [0]],
];
function renderLedger(t) {
  t.innerHTML = '<thead><tr><th>Year</th><th>Paper</th>' + MOVES.map((m, i) => `<th><a href="${MOVE_IDS[i]}.html" style="text-decoration:none">${String(i + 1).padStart(2, '0')} ${m}</a></th>`).join('') + '</tr></thead>';
  const tb = document.createElement('tbody');
  LEDGER.forEach(([y, title, p, sec]) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${y}</td><td></td>` + MOVES.map((m, i) => `<td>${i === p ? `<span class="dot" title="${m}: main contribution"></span>` : sec.includes(i) ? `<span class="ring" title="${m}: also touched"></span>` : ''}</td>`).join('');
    tr.children[1].textContent = title;
    tb.appendChild(tr);
  });
  t.appendChild(tb);
}

/* Deterministic pseudo-random numbers, so figures look the same on every visit. */
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

/* ---- Tokens: the model's only view of language ----
   Each word becomes a token: an id number and a shape. The reader sees shapes, not words,
   so whatever they know on a page they learned from the data on that page.
   body.decoded swaps every token back to its English word. */
const GLYPHS = [
  '<circle cx="8" cy="8" r="6.2"/>',
  '<path d="M8 1.5 14.8 14H1.2z"/>',
  '<rect x="2" y="2" width="12" height="12" rx="1"/>',
  '<path d="M8 .8 15.2 8 8 15.2.8 8z"/>',
  '<path d="m8 .8 2.2 4.6 5 .7-3.6 3.5.9 5L8 12.2l-4.5 2.4.9-5L.8 6.1l5-.7z"/>',
  '<path d="M8 14.5 14.8 2H1.2z"/>',
  '<circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="2.8"/>',
  '<path d="M6 1h4v5h5v4h-5v5H6v-5H1V6h5z"/>',
  '<path d="M4.4 1.8h7.2L15.2 8l-3.6 6.2H4.4L.8 8z"/>',
  '<path d="M8 1.5a6.5 6.5 0 0 0 0 13z"/><circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  '<rect x="2" y="2" width="12" height="12" rx="1" fill="none" stroke="currentColor" stroke-width="2.6"/>',
  '<path d="M1.5 3 8 8l-6.5 5zM8.5 3 15 8l-6.5 5z"/>',
  '<path d="M2.5.8 8 6.3 13.5.8l1.7 1.7L9.7 8l5.5 5.5-1.7 1.7L8 9.7l-5.5 5.5-1.7-1.7L6.3 8 .8 2.5z"/>',
  '<path d="M10 1a7 7 0 1 0 5 11.5A6 6 0 0 1 10 1z"/>',
  '<circle cx="4.3" cy="8" r="3.3"/><circle cx="11.7" cy="8" r="3.3"/>',
  '<rect x="1" y="1.5" width="14" height="3.2"/><rect x="1" y="6.4" width="14" height="3.2"/><rect x="1" y="11.3" width="14" height="3.2"/>',
  '<path d="M8 .8 15 8h-4v7.2H5V8H1z"/>',
  '<rect x="4.5" y="1" width="7" height="14" rx="3.5"/>',
  '<path d="M8 2.5 14 13.5H2z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>',
  '<path d="M8 1.8 14.2 8 8 14.2 1.8 8z" fill="none" stroke="currentColor" stroke-width="2.4"/>',
];
const TOK_COLORS = ['#e2562c', '#2f5d8a', '#3f8f4e', '#8a4f9e', '#b07d12', '#1d1c1a'];
function makeLex(words, seed = 1) {
  const r = rng(seed), lex = {}, used = new Set();
  words.forEach((w, i) => {
    let id; do id = 100 + Math.floor(r() * 9800); while (used.has(id)); used.add(id);
    lex[w] = { w, id, g: GLYPHS[i % GLYPHS.length], c: TOK_COLORS[(i + Math.floor(i / GLYPHS.length)) % TOK_COLORS.length] };
  });
  return lex;
}
/* An HTML token chip. opts.id shows the token number. */
function tok(lex, w, opts = {}) {
  const t = lex[w], s = h('span', 'tok' + (opts.cls ? ' ' + opts.cls : ''));
  s.style.color = t.c; s.dataset.w = w; s.title = 'token ' + t.id;
  s.innerHTML = `<svg class="g" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${t.g}</svg>${opts.id ? `<small>${t.id}</small>` : ''}<span class="en">${w}</span>`;
  return s;
}
/* The same token drawn inside an SVG figure, centred on (x, y). */
function tokSvg(p, lex, w, x, y, size = 18, a = {}) {
  const t = lex[w], g = el('g', { class: 'tok-svg' }, p);
  const gl = el('g', { class: 'g', transform: `translate(${x - size / 2},${y - size / 2}) scale(${size / 16})`, fill: t.c, color: t.c }, g);
  gl.innerHTML = t.g;
  tx(g, x, y + 5, w, { class: 'en', 'text-anchor': 'middle', 'font-size': 15, ...a });
  return g;
}
/* Every .decode-btn toggles English on and off for the whole page. */
function setDecoded(on) {
  document.body.classList.toggle('decoded', on);
  document.querySelectorAll('.decode-btn').forEach(b => b.textContent = on ? 'Back to tokens' : 'Decode the tokens');
}
document.addEventListener('click', e => { const b = e.target.closest('.decode-btn'); if (b) setDecoded(!document.body.classList.contains('decoded')); });

/* A corpus the reader can inspect: click a token to see where it appears and what followed it. */
function corpusView(box, lines, lex) {
  box.classList.add('corpus');
  const rows = lines.map(l => l.split(' ')), cells = rows.map(() => []);
  const grid = h('div', 'corpus-lines'); box.appendChild(grid);
  rows.forEach((r, li) => {
    const line = h('div', 'cline'); line.appendChild(h('i', '', String(li + 1)));
    r.forEach(w => { const c = tok(lex, w, { cls: 'click' }); c.onclick = () => select(w); line.appendChild(c); cells[li].push(c); });
    grid.appendChild(line);
  });
  const info = h('div', 'corpus-info'); box.appendChild(info);
  const hint = () => { info.innerHTML = ''; info.append(h('span', 'hint', 'Click any token to see where it appears and what came straight after it.')); };
  function select(w) {
    const counts = {}; let n = 0;
    rows.forEach((r, li) => r.forEach((x, wi) => {
      cells[li][wi].classList.remove('hit', 'nxt');
    }));
    rows.forEach((r, li) => r.forEach((x, wi) => {
      if (x !== w) return; n++; cells[li][wi].classList.add('hit');
      if (wi + 1 < r.length) { counts[r[wi + 1]] = (counts[r[wi + 1]] || 0) + 1; cells[li][wi + 1].classList.add('nxt'); }
    }));
    info.innerHTML = '';
    const head = h('div', 'ci-head'); head.append(tok(lex, w, { id: 1 }), document.createTextNode(` appears ${n} time${n === 1 ? '' : 's'}. ${Object.keys(counts).length ? 'Straight after it came:' : 'It always ends the line.'}`));
    info.appendChild(head);
    const tot = Object.values(counts).reduce((a, b) => a + b, 0);
    Object.entries(counts).sort((a, b) => b[1] - a[1]).forEach(([x, c]) => {
      const r = h('div', 'ci-row'); const bar = h('b'); bar.style.width = (c / tot * 100) + '%';
      const track = h('span', 'ci-track'); track.appendChild(bar);
      r.append(tok(lex, x), track, h('span', 'mono', '×' + c)); info.appendChild(r);
    });
  }
  hint();
  return { select, clear() { cells.flat().forEach(c => c.classList.remove('hit', 'nxt')); hint(); } };
}
