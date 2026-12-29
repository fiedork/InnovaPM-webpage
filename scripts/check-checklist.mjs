import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';

const root = resolve(import.meta.dirname, '..');
const errors = [];

function eq(actual, expected, label = 'eq') {
  if (actual !== expected) {
    errors.push(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function ok(cond, label = 'ok') {
  if (!cond) {
    errors.push(`${label}: expected truthy value`);
  }
}

function read(rel) {
  return readFileSync(resolve(root, rel), 'utf8');
}

const src = readFileSync(resolve(root, 'assets/checklist.js'), 'utf8');
const ctx = {};
vm.runInNewContext(src, ctx);

const C = ctx.InnovaChecklistCore;
ok(Boolean(C), 'InnovaChecklistCore defined');
eq(C.STORAGE_KEY, 'innovapm_agent_ai_checklist_v1', 'STORAGE_KEY');
eq(C.TOTAL, 16, 'TOTAL');
eq(C.PILLARS.length, 4, 'PILLARS count');
eq(C.PILLARS.flatMap((p) => p.items).filter((i) => i.blocker).map((i) => i.id).join(), '6,9,12', 'blocker IDs');

eq(C.evaluate([]).tone, 'idle', 'evaluate 0 -> idle');
eq(C.evaluate([1, 2, 3, 4, 5, 6, 7]).tone, 'stop', 'evaluate 7 -> stop');
eq(C.evaluate([1, 2, 3, 4, 5, 6, 7]).pill, 'STOP — za wcześnie na pilotaż', 'evaluate 7 pill');
eq(C.evaluate([1, 2, 3, 4, 5, 7, 8, 10]).pill, 'STOP — brak warunku krytycznego', 'evaluate 8 missing blockers pill');
eq(C.evaluate([1, 2, 3, 4, 5, 7, 8, 10]).missingBlockers.map((b) => b.id).join(), '6,9,12', 'missingBlockers IDs');
eq(C.evaluate([1, 2, 3, 4, 5, 6, 9, 12]).tone, 'warn', 'evaluate 8 with blockers -> warn');
eq(C.evaluate([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]).tone, 'warn', 'evaluate 13 -> warn');
eq(C.evaluate([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]).tone, 'go', 'evaluate 14 -> go');
const allIds = C.PILLARS.flatMap((p) => p.items).map((i) => i.id);
const missingBlocker12 = allIds.filter((id) => id !== 12);
eq(C.evaluate(missingBlocker12).tone, 'stop', 'evaluate 15 missing blocker 12 -> tone stop');
eq(C.evaluate(missingBlocker12).pill, 'STOP — brak warunku krytycznego', 'evaluate 15 missing blocker 12 -> pill');

eq(JSON.stringify(C.parseState(null)), '{"processName":"","checkedIds":[]}', 'parseState null');
eq(JSON.stringify(C.parseState('{zly')), '{"processName":"","checkedIds":[]}', 'parseState invalid JSON');
eq(JSON.stringify(C.parseState('[]')), '{"processName":"","checkedIds":[]}', 'parseState array JSON');
eq(JSON.stringify(C.parseState('{"processName":5,"checkedIds":[3,3,99,"4",6]}')), '{"processName":"","checkedIds":[3,6]}', 'parseState invalid fields & dupes');
eq(JSON.stringify(C.parseState('{"processName":"Serwis","checkedIds":[1]}')), '{"processName":"Serwis","checkedIds":[1]}', 'parseState valid');

const s = C.buildSummary({ processName: '<b>&"', checkedIds: [], dateLabel: '19.12.2026' });
ok(s.includes('Oceniany proces: <b>&"'), 'buildSummary literal processName');
ok(s.includes('Data oceny: 19.12.2026'), 'buildSummary dateLabel');
ok(s.includes('- [STOP] Punkt 6: Właściciel biznesowy odpowiedzialny za wynik'), 'buildSummary blocker line');
ok(s.trim().endsWith('Źródło: innova.pm/know-how/checklista-agent-ai/'), 'buildSummary source line');
ok(C.buildSummary({ processName: '   ', checkedIds: [], dateLabel: 'x' }).includes('Oceniany proces: (nie podano)'), 'buildSummary blank processName');
ok(C.buildSummary({ processName: '', checkedIds: [], dateLabel: 'x' }).includes('Oceniany proces: (nie podano)'), 'buildSummary empty processName');

const nonBlockerIds = allIds.filter((id) => ![6, 9, 12].includes(id));
const sOnlyBlockers = C.buildSummary({ processName: 'Test', checkedIds: nonBlockerIds, dateLabel: '19.12.2026' });
ok(!sOnlyBlockers.includes('Pozostałe punkty'), 'buildSummary with only blockers unchecked omits Pozostałe punkty heading');
ok(sOnlyBlockers.includes('- [STOP] Punkt 6:'), 'buildSummary with only blockers unchecked includes STOP 6');
ok(sOnlyBlockers.includes('- [STOP] Punkt 9:'), 'buildSummary with only blockers unchecked includes STOP 9');
ok(sOnlyBlockers.includes('- [STOP] Punkt 12:'), 'buildSummary with only blockers unchecked includes STOP 12');
ok(!sOnlyBlockers.includes('\n\n\nŹródło:') && sOnlyBlockers.includes('\n\nŹródło:'), 'buildSummary with only blockers unchecked has single blank line before Źródło:');

ok(!s.includes('\n\n\nŹródło:') && s.includes('\n\nŹródło:'), 'buildSummary with none checked has single blank line before Źródło:');

const sAllChecked = C.buildSummary({ processName: 'Test', checkedIds: allIds, dateLabel: '19.12.2026' });
ok(sAllChecked.includes('Wszystkie 16 kryteriów zostało spełnionych.'), 'buildSummary all 16 checked includes completion line');
ok(!sAllChecked.includes('[STOP]'), 'buildSummary all 16 checked has no [STOP]');
ok(!sAllChecked.includes('\n\n\nŹródło:') && sAllChecked.includes('\n\nŹródło:'), 'buildSummary all 16 checked has single blank line before Źródło:');

eq(C.formatDate(new Date(2026, 11, 19)), '19.12.2026', 'formatDate');
eq(C.formatDate(new Date(2026, 0, 5)), '05.01.2026', 'formatDate uses the given date, not today');

const html = read('index.html');
ok(!html.includes('<section id="checklista-agent-ai"') && !html.includes('href="#checklista-agent-ai"'), 'index.html has no checklist section or #checklista-agent-ai anchor');
ok(!html.includes('checklist.css') && !html.includes('checklist.js'), 'index.html does not load checklist assets');
ok(!html.includes('data-i18n="ckl.en_note"'), 'index.html does not contain ckl.en_note');

const page = read('know-how/checklista-agent-ai/index.html');
ok(/<section id="checklista-agent-ai"[^>]*class="[^"]*ipm-ckl/.test(page), 'checklist section exists on subpage with ipm-ckl class');
ok(page.includes('<!-- /checklista-agent-ai -->'), 'checklist section end comment exists on subpage');
ok(/<h1[^>]*id="ipm-ckl-title"/.test(page), 'checklist subpage uses h1#ipm-ckl-title');
ok(!/<h4\b/i.test(page), 'checklist subpage contains no <h4');
ok(/<h2[^>]*id="ipm-ckl-summary-heading"/.test(page), 'summary heading is <h2');
ok(/<h3[^>]*id="ipm-ckl-verdict-heading"/.test(page), 'verdict heading is <h3');
ok(!/data-i18n=/.test(page), 'checklist subpage contains no data-i18n attributes');
ok(/<link rel="canonical" href="https:\/\/innova\.pm\/know-how\/checklista-agent-ai\/"\s*\/?>/.test(page), 'checklist subpage has self-canonical');
ok(!/http-equiv="refresh"/.test(page) && !/location\.replace/.test(page), 'checklist subpage is not a redirect');
ok(
  page.includes('/assets/checklist.css?v=20261229') && page.includes('<script src="/assets/checklist.js?v=20261222" defer></script>'),
  'checklist CSS and deferred JS linked on subpage',
);
ok(
  page.includes('href="/?priorytet=ai#kontakt"') &&
    /id="ipm-ckl-cta"[^>]*data-cta-location="checklist"|data-cta-location="checklist"[^>]*id="ipm-ckl-cta"/.test(page),
  'checklist subpage CTA links to /?priorytet=ai#kontakt with data-cta-location="checklist"',
);
ok(page.includes('id="cookie-banner"') && page.includes('href="/#know-how"'), 'checklist subpage includes cookie banner and back link to /#know-how');
const section = page.slice(page.indexOf('id="checklista-agent-ai"'), page.indexOf('<!-- /checklista-agent-ai -->'));
ok(!/<section\b/.test(section), 'no nested <section> inside checklist section');

// Criteria must be present in static HTML (crawlers without JavaScript) and match PILLARS.
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pillarBlocks = section.split('<div class="ipm-ckl-pillar" data-pillar-id="').slice(1);
eq(pillarBlocks.length, C.PILLARS.length, 'static pillar count');
eq((section.match(/data-item-id="/g) || []).length, 16, 'static data-item-id count');
const stopIds = [];
C.PILLARS.forEach((pillar, i) => {
  const block = pillarBlocks[i] || '';
  ok(block.startsWith(`${pillar.id}"`), `static pillar ${pillar.id} order`);
  ok(block.includes(`<h2 class="ipm-ckl-pillar__title">${esc(pillar.title)}</h2>`), `static pillar ${pillar.id} title`);
  ok(
    block.includes(`<span class="ipm-ckl-pillar__count" id="ipm-ckl-count-${pillar.id}">0 / ${pillar.items.length}</span>`),
    `static pillar ${pillar.id} count`,
  );
  for (const item of pillar.items) {
    const li = block.match(new RegExp(`<li class="([^"]*)" data-item-id="${item.id}">([\\s\\S]*?)</li>`));
    ok(Boolean(li), `static item ${item.id} exists in pillar ${pillar.id}`);
    if (!li) continue;
    const [, cls, body] = li;
    eq(cls, item.blocker ? 'ipm-ckl-item is-blocker-unchecked' : 'ipm-ckl-item', `static item ${item.id} class`);
    ok(body.includes(`for="ipm-ckl-cb-${item.id}"`), `static item ${item.id} label for`);
    ok(
      body.includes(`<input type="checkbox" class="ipm-ckl-checkbox" id="ipm-ckl-cb-${item.id}" data-id="${item.id}" autocomplete="off" />`),
      `static item ${item.id} checkbox`,
    );
    ok(body.includes(`<span class="ipm-ckl-item__title">${item.id}. ${esc(item.title)}</span>`), `static item ${item.id} title`);
    ok(body.includes(`<span class="ipm-ckl-item__desc">${esc(item.desc)}</span>`), `static item ${item.id} desc`);
    if (body.includes('<span class="ipm-ckl-blocker-tag">Warunek STOP</span>')) stopIds.push(item.id);
  }
});
eq((section.match(/class="ipm-ckl-blocker-tag"/g) || []).length, 3, 'static blocker tag count');
eq(stopIds.join(), '6,9,12', 'static blocker tags on 6, 9, 12');

const css = read('assets/checklist.css').replace(/\/\*[\s\S]*?\*\//g, '');
const FOREIGN_OK = new Set(['checklista-agent-ai', 'cookie-banner', 'ipm-page', 'skip-link']);
for (const m of css.matchAll(/[.#]([a-zA-Z][\w-]*)/g)) {
  ok(/^(ipm-ckl|is-)/.test(m[1]) || FOREIGN_OK.has(m[1]) || /^[0-9a-f]{3,8}$/i.test(m[1]), `selector ${m[0]}`);
}
for (const m of css.matchAll(/--([\w-]+)\s*:/g)) {
  ok(m[1].startsWith('ipm-ckl-'), `var --${m[1]}`);
}
const siteCss = read('assets/site.css');
ok(!/scroll-margin-top/.test(css), 'checklist.css does not set scroll-margin-top');
ok(/scroll-padding-top/.test(siteCss), 'site.css sets scroll-padding-top');
ok(!css.includes('ipm-ckl-teaser'), 'checklist.css no longer contains ipm-ckl-teaser');
ok(!css.includes('ipm-ckl__en-note'), 'checklist.css no longer contains .ipm-ckl__en-note');
ok(css.includes('.ipm-ckl-title'), 'checklist.css defines .ipm-ckl-title');
ok(siteCss.includes('.ipm-ckl-teaser'), 'site.css contains .ipm-ckl-teaser');
ok(
  !/\.ipm-ckl-teaser:focus-visible\s*\{[^}]*--ipm-sky/.test(siteCss),
  'teaser :focus-visible does not use --ipm-sky',
);
ok(!/outline\s*:\s*none\b/i.test(css), 'checklist.css contains no outline: none');
const inputRule = css.match(/\.ipm-ckl-input\s*\{([^}]*)\}/);
ok(Boolean(inputRule), '.ipm-ckl-input rule exists');
ok(inputRule && !inputRule[1].includes('--ipm-line'), '.ipm-ckl-input border does not use --ipm-line');
const placeholderRule = css.match(/\.ipm-ckl-input::placeholder\s*\{([^}]*)\}/);
ok(Boolean(placeholderRule) && placeholderRule[1].includes('--ipm-text'), '.ipm-ckl-input::placeholder uses --ipm-text');
ok(!css.includes('main > :not('), 'checklist.css does not contain main > :not(');
ok(/position:\s*sticky/.test(css) && css.includes('var(--ipm-header-h)'), 'checklist.css sticky bar uses --ipm-header-h');

const js = read('assets/checklist.js');
ok(
  !js.includes("createElement('input')") && !js.includes("createElement('h2')") && !js.includes('renderPillars'),
  'checklist.js does not render the criteria',
);
ok(js.includes('function bindPillars') && js.includes('function syncPillars'), 'checklist.js binds and syncs static criteria');
ok(
  js.includes("classList.add('ipm-ckl-printing')") &&
    /afterprint/.test(js) &&
    js.includes("classList.remove('ipm-ckl-printing')"),
  'checklist.js toggles ipm-ckl-printing around print and cleans up on afterprint',
);
for (const ev of ['checklist_start', 'checklist_print', 'checklist_copy', 'checklist_reset']) {
  ok(js.includes(`'${ev}'`), `checklist.js tracks ${ev}`);
}
ok(!/processName[^;\n]*innovaTrack|innovaTrack[^;\n]*processName/.test(js), 'processName is never passed to innovaTrack');
ok(css.includes('body.ipm-ckl-printing > .skip-link'), 'print mode hides the fixed skip link');
ok(/body\.ipm-ckl-printing/.test(css) && /@media print/.test(css), 'checklist.css defines body.ipm-ckl-printing @media print rules');
ok(!js.includes("getElementById('challenge')"), 'checklist.js no longer preselects #challenge');
ok(
  js.includes("ta.style.top = '0'") &&
    js.includes("ta.style.left = '0'") &&
    js.includes('preventScroll: true'),
  'checklist.js fallbackCopy pins fixed textarea at 0,0 and prevents scroll on focus',
);

// UI behaviour on a minimal DOM stub: restore, change, reset, bfcache, tracking privacy.
function runUi(stored) {
  const makeEl = (attrs = {}) => {
    const classes = new Set();
    const listeners = {};
    return {
      style: {}, value: '', textContent: '', checked: false, className: '', attrs, listeners, classes,
      classList: {
        add: (c) => classes.add(c),
        remove: (c) => classes.delete(c),
        toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)),
      },
      getAttribute: (k) => attrs[k],
      addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
      appendChild() {},
      fire(type, event = {}) { (listeners[type] || []).forEach((fn) => fn(event)); },
    };
  };
  const els = new Map([...page.matchAll(/\bid="([^"]+)"/g)].map((m) => [m[1], makeEl()]));
  const lis = new Map(allIds.map((id) => [id, makeEl()]));
  for (const id of allIds) els.get(`ipm-ckl-cb-${id}`).closest = () => lis.get(id);
  els.get('ipm-ckl-pillars').querySelector = (sel) => lis.get(Number(sel.match(/data-item-id="(\d+)"/)[1]));
  const links = [...page.matchAll(/data-ckl-link="([^"]+)"/g)].map((m) => makeEl({ 'data-ckl-link': m[1] }));
  const store = new Map(stored ? [[C.STORAGE_KEY, stored]] : []);
  const events = [];
  const win = makeEl();
  const document = {
    readyState: 'complete',
    body: makeEl(),
    getElementById: (id) => els.get(id) || null,
    querySelectorAll: (sel) => (sel === '[data-ckl-link]' ? links : []),
    createElement: () => makeEl(),
    createTextNode: () => makeEl(),
    addEventListener() {},
  };
  Object.assign(win, {
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    innovaTrack: (name, params) => events.push([name, { ...params }]),
    print() {},
  });
  vm.runInNewContext(src, {
    window: win, document, setTimeout, clearTimeout,
    navigator: { clipboard: { writeText: () => Promise.resolve() } },
  });
  const box = (id) => els.get(`ipm-ckl-cb-${id}`);
  return {
    win, events, links, box,
    el: (id) => els.get(id),
    set(id, on) { box(id).checked = on; box(id).fire('change'); },
    checked: () => allIds.filter((id) => box(id).checked).join(),
    marked: () => allIds.filter((id) => lis.get(id).classes.has('is-checked')).join(),
    score: () => els.get('ipm-ckl-score-top').textContent,
    saved: () => JSON.parse(store.get(C.STORAGE_KEY)),
  };
}
{
  const secret = 'Tajny proces';
  const ui = runUi(JSON.stringify({ processName: secret, checkedIds: [1, 6] }));
  eq(ui.checked(), '1,6', 'UI restores stored checkboxes');
  eq(ui.marked(), '1,6', 'UI restores stored classes');
  eq(ui.score(), '2', 'UI restores stored score');
  eq(ui.el('ipm-ckl-process').value, secret, 'UI restores process name');
  ui.set(9, true);
  eq(ui.score(), '3', 'UI change updates score');
  eq(ui.saved().checkedIds.join(), '1,6,9', 'UI change saves state');
  ui.box(9).checked = false;
  ui.box(2).checked = true;
  ui.win.fire('pageshow', { persisted: true });
  eq(ui.checked(), '1,6,9', 'UI resyncs after bfcache restore');
  ui.el('ipm-ckl-print').fire('click');
  ui.el('ipm-ckl-copy').fire('click');
  ui.el('ipm-ckl-reset').fire('click');
  eq(ui.checked() + ui.marked(), '', 'UI reset clears checkboxes and classes');
  eq(ui.score(), '0', 'UI reset clears score');
  ui.set(6, true);
  eq(ui.score(), '1', 'UI works after reset');
  eq(ui.events.map(([name]) => name).join(), 'checklist_start,checklist_print,checklist_copy,checklist_reset', 'UI checklist events');
  ui.links.forEach((link) => link.fire('click'));
  eq(
    JSON.stringify(ui.events.slice(4)),
    JSON.stringify(['home_wdrozenia', 'home_uslugi', 'home_o_mnie'].map((t) => ['cta_click', { cta_target: t, cta_location: 'checklist_guide' }])),
    'UI guide links send cta_click',
  );
  ok(!JSON.stringify(ui.events).includes(secret), 'UI never sends process name to analytics');
}
ok(!/<a\b(?=[^>]*#kontakt)(?=[^>]*data-ckl-link)/.test(page), 'consultation links are not tracked twice');
ok(css.includes('content: attr(data-label)'), 'mobile table shows column labels');

// SEO etap 2: nagłówki usług z opisem i dwa wejścia do checklisty ze strony głównej
for (const n of [1, 2, 3, 4]) {
  ok(
    new RegExp(`<h3 class="ipm-tile__title"><span data-i18n="services\\.s${n}_title">[^<]+</span> <span class="ipm-tile__sub" data-i18n="services\\.s${n}_sub">[^<]+</span></h3>`).test(html),
    `service ${n} heading has name and description separated by a space`,
  );
}
const checklistLink = (location, key) =>
  `<a class="ipm-link [\\w-]+" href="/know-how/checklista-agent-ai/" data-cta-location="${location}" data-i18n="${key}">[^<]+</a>`;
const tiles = html.match(/<article class="ipm-tile ipm-reveal">[\s\S]*?<\/article>/g) || [];
ok(
  new RegExp(`</ul>\\s*${checklistLink('uslugi_checklist', 'services.s2_link')}\\s*</div>\\s*</article>`).test(tiles[1] || ''),
  'tile 2 ends with the checklist link (uslugi_checklist)',
);
const supportCase = (html.match(/<article class="ipm-case[^"]*">[\s\S]*?<\/article>/g) || [])
  .find((a) => a.includes('cases.c1_title')) || '';
ok(
  new RegExp(`data-i18n="cases\\.c1_limit">[^<]+</p>\\s*${checklistLink('wdrozenia_checklist', 'cases.c1_link')}\\s*<blockquote`).test(supportCase),
  'support case has the checklist link before the quote (wdrozenia_checklist)',
);
ok(/\.ipm-tile__sub \{[^}]*display: block;[^}]*font-size: 15px;/.test(siteCss), 'site.css styles the service description');
ok(
  /@supports \(grid-template-rows: subgrid\) \{\s*\.ipm-tiles \{[^}]*\}\s*\.ipm-tiles > \.ipm-tile \{[^}]*grid-template-rows: subgrid;/.test(siteCss),
  'site.css aligns service tiles with subgrid',
);
eq((html.match(/href="\/know-how\/checklista-agent-ai\/"/g) || []).length, 6, 'index.html links to the checklist from nav, footer, tiles and teaser');
ok(html.includes('Checklista agenta AI'), 'index.html uses the sitelink label Checklista agenta AI');
ok(html.includes('<script src="./assets/home.js?v=20261226"></script>'), 'index.html references home.js?v=20261226');
ok(
  /<loc>https:\/\/innova\.pm\/<\/loc>\s*<lastmod>2026-12-25<\/lastmod>/.test(read('sitemap.xml')),
  'sitemap lastmod for the home page',
);

const homeJs = read('assets/home.js');
ok(!homeJs.includes('ckl.en_note'), 'assets/home.js does not contain ckl.en_note');
ok(/priorytet/.test(homeJs) && homeJs.includes('contact.ch2'), 'assets/home.js handles priorytet=ai with contact.ch2');
ok(/!\s*challenge\.value|challenge\.value\s*===\s*''/.test(homeJs), 'assets/home.js preselects #challenge only when empty');
for (const f of [
  'index.html',
  '404.html',
  'polityka-prywatnosci/index.html',
  'cross-media/index.html',
  'cross-media/en/index.html',
  'know-how/checklista-agent-ai/index.html',
]) {
  ok(read(f).includes('analytics.js?v=20261222'), `${f}: references analytics.js?v=20261222`);
}

ok(
  html.includes('<section id="know-how"') && html.includes('<span id="wiedza" aria-hidden="true"></span>'),
  'Know-how section uses #know-how and preserves #wiedza span',
);
ok(
  !html.includes('href="#wiedza"') && (html.match(/href="#know-how"/g) || []).length >= 2,
  'navigation links use #know-how instead of #wiedza',
);
ok(
  /href="\/know-how\/checklista-agent-ai\/"[^>]*class="[^"]*ipm-ckl-teaser|class="[^"]*ipm-ckl-teaser[^"]*"[^>]*href="\/know-how\/checklista-agent-ai\/"/.test(html),
  'knowhow_teaser uses .ipm-ckl-teaser and links to /know-how/checklista-agent-ai/',
);
ok(
  /href="\/know-how\/checklista-agent-ai\/"[^>]*data-cta-location="knowhow_teaser"|data-cta-location="knowhow_teaser"[^>]*href="\/know-how\/checklista-agent-ai\/"/.test(html),
  'knowhow_teaser links to /know-how/checklista-agent-ai/ with data-cta-location',
);

function runRedirect(file, search) {
  const doc = read(file);
  const script = doc.match(/<script>([\s\S]*?)<\/script>/)[1];
  let target = null;
  vm.runInNewContext(script, { location: { search, replace: (u) => { target = u; } } });
  return { page: doc, target };
}

eq(runRedirect('know-how/index.html', '?a=1').target, '/?a=1#know-how', 'know-how redirect preserves search');

{
  const f = 'know-how/index.html';
  const p = read(f);
  const pWithoutCsp = p.replace(/<meta\s+http-equiv="Content-Security-Policy"[^>]*>/gi, '');
  ok(p.includes('<meta name="robots" content="noindex,follow">'), `${f}: noindex,follow`);
  ok(p.includes('<link rel="canonical" href="https://innova.pm/">'), `${f}: canonical`);
  ok(/http-equiv="refresh" content="0; url=\/#/.test(p), `${f}: meta refresh`);
  ok(
    !pWithoutCsp.includes('googletagmanager') && !pWithoutCsp.includes('analytics.js'),
    `${f}: no GA`,
  );
}
ok(read('sitemap.xml').includes('<loc>https://innova.pm/know-how/checklista-agent-ai/</loc>'), 'sitemap includes checklist subpage');
ok(!read('sitemap.xml').includes('<loc>https://innova.pm/know-how/</loc>'), 'sitemap excludes /know-how/');
for (const f of [
  'index.html',
  '404.html',
  'polityka-prywatnosci/index.html',
  'cross-media/index.html',
  'cross-media/en/index.html',
  'know-how/checklista-agent-ai/index.html',
]) {
  ok(read(f).includes('site.css?v=20261230'), `${f}: references site.css?v=20261230`);
}

// --- SEO/GEO etap 1: metadane, JSON-LD, sekcja objaśnień, grafika OG ---
const PAGE_URL = 'https://innova.pm/know-how/checklista-agent-ai/';
const TITLE = 'Checklista wdrożenia agenta AI: czy proces jest gotowy?';
const DESC = 'Sprawdź jeden proces przed pilotażem agenta AI: 16 kryteriów, 3 warunki STOP, wynik GO lub STOP i arkusz PDF na zarząd. 10 minut, bez rejestracji.';
const OG_IMAGE = 'https://innova.pm/assets/og-checklista-agent-ai.jpg';
const OG_ALT = 'Checklista InnovaPM: czy proces w Twojej firmie jest gotowy na agenta AI? 16 kryteriów, 3 warunki STOP';

function metas(attr, name) {
  return [...page.matchAll(/<meta\s+(name|property)="([^"]+)"\s+content="([^"]*)"\s*\/?>/g)]
    .filter((m) => m[1] === attr && m[2] === name)
    .map((m) => m[3]);
}
function meta(attr, name, value) {
  eq(JSON.stringify(metas(attr, name)), JSON.stringify([value]), `meta ${name}`);
}
eq(page.match(/<title>([^<]*)<\/title>/)?.[1], TITLE, '<title>');
meta('property', 'og:title', TITLE);
meta('name', 'twitter:title', TITLE);
meta('name', 'description', DESC);
meta('property', 'og:description', DESC);
meta('name', 'twitter:description', DESC);
meta('name', 'robots', 'index,follow,max-image-preview:large');
meta('property', 'og:image', OG_IMAGE);
meta('name', 'twitter:image', OG_IMAGE);
meta('property', 'og:image:alt', OG_ALT);
meta('property', 'og:image:width', '1200');
meta('property', 'og:image:height', '630');

const ld = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
eq(ld.length, 1, 'one JSON-LD block');
ok(page.indexOf('application/ld+json') < page.indexOf('</head>'), 'JSON-LD is in <head>');
let graph = [];
try { graph = JSON.parse(ld[0][1])['@graph']; } catch (e) { errors.push(`JSON-LD parse: ${e.message}`); }
function node(type, id) {
  const found = graph.filter((n) => n['@type'] === type);
  eq(found.length, 1, `JSON-LD one ${type}`);
  eq(found[0]?.['@id'], id, `JSON-LD ${type} @id`);
  return found[0] || {};
}
eq(graph.length, 5, 'JSON-LD graph size');
const PERSON = 'https://innova.pm/#krzysztof-fiedorowicz';
const ORG = 'https://innova.pm/#organization';
const webpage = node('WebPage', `${PAGE_URL}#webpage`);
const app = node('WebApplication', `${PAGE_URL}#checklista`);
const crumbs = node('BreadcrumbList', `${PAGE_URL}#breadcrumb`);
const person = node('Person', PERSON);
const org = node('Organization', ORG);
eq(webpage.url, PAGE_URL, 'WebPage url');
eq(webpage.name, TITLE, 'WebPage name equals title');
eq(webpage.description, DESC, 'WebPage description');
eq(webpage.inLanguage, 'pl', 'WebPage inLanguage');
eq(webpage.isPartOf?.['@id'], 'https://innova.pm/#website', 'WebPage isPartOf');
eq(webpage.breadcrumb?.['@id'], crumbs['@id'], 'WebPage breadcrumb');
eq(webpage.mainEntity?.['@id'], app['@id'], 'WebPage mainEntity');
eq(webpage.author?.['@id'], PERSON, 'WebPage author');
eq(webpage.publisher?.['@id'], ORG, 'WebPage publisher');
eq(webpage.datePublished, '2026-12-19', 'WebPage datePublished');
eq(webpage.dateModified, '2026-12-29', 'WebPage dateModified');
eq(webpage.primaryImageOfPage?.url, OG_IMAGE, 'WebPage primaryImageOfPage');
eq(app.name, 'Checklista gotowości procesu na agenta AI', 'app name');
eq(app.url, PAGE_URL, 'app url');
eq(app.applicationCategory, 'BusinessApplication', 'app category');
eq(app.operatingSystem, 'Web', 'app operatingSystem');
eq(app.inLanguage, 'pl', 'app inLanguage');
eq(app.isAccessibleForFree, true, 'app free');
eq(app.offers?.['@type'], 'Offer', 'app offer type');
eq(app.offers?.price, '0', 'app price');
eq(app.offers?.priceCurrency, 'PLN', 'app currency');
eq(app.creator?.['@id'], PERSON, 'app creator');
eq(app.publisher?.['@id'], ORG, 'app publisher');
eq(
  JSON.stringify((crumbs.itemListElement || []).map((i) => [i.position, i.name, i.item])),
  JSON.stringify([[1, 'InnovaPM', 'https://innova.pm/'], [2, 'Checklista gotowości na agenta AI', PAGE_URL]]),
  'breadcrumb items',
);
eq(person.name, 'Krzysztof Fiedorowicz', 'person name');
eq(person.url, 'https://innova.pm/#o-mnie', 'person url');
eq(org.name, 'InnovaPM', 'org name');
eq(org.url, 'https://innova.pm/', 'org url');
eq((page.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] || ''), 'Checklista wdrożenia agenta AI: czy proces w Twojej firmie jest gotowy?', 'h1 text');
ok(page.includes('<p class="ipm-section-head__aside">Proces jest gotowy na pilotaż agenta AI, gdy spełnia co najmniej 14 z 16 kryteriów, w tym trzy warunki STOP: ma właściciela biznesowego, jedno źródło prawdy dla danych oraz spisane zasady NDA i RODO bez uzależnienia od jednego dostawcy. Zaznacz to, co jest w firmie ustalone i potwierdzone. Wynik zapiszesz jako PDF na spotkanie zarządu.</p>'), 'answer-first intro');
ok(page.includes('Podczas bezpłatnej, 30-minutowej konsultacji wskażę główne blokery i ocenię sens 7-dniowej diagnozy.'), 'CTA in first person singular');
const goSet = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
eq(`${C.evaluate(goSet).tone},${C.evaluate(goSet.slice(1)).tone}`, 'go,warn', 'intro threshold (14 of 16) matches the tool');
ok(!/FAQPage|aggregateRating|"review"/i.test(page), 'no FAQPage, ratings or reviews');

const guideStart = page.indexOf('<section id="jak-czytac-wynik"');
const mainEnd = page.indexOf('</main>');
ok(guideStart > page.indexOf('<!-- /checklista-agent-ai -->') && guideStart < mainEnd, 'guide is in <main> after checklist');
ok(/<!-- \/checklista-agent-ai -->\s*<section id="jak-czytac-wynik" class="ipm-section ipm-section--light ipm-ckl-guide" aria-labelledby="ipm-ckl-guide-title">/.test(page), 'guide section markup directly after checklist');
const guide = guideStart < 0 ? '' : page.slice(guideStart, mainEnd);
const plain = (h) => h
  .replace(/<\/?(a|span|strong|time|em)\b[^>]*>/g, '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();
const all = (tag) => [...guide.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) => plain(m[1]));
const same = (actual, expected, label) => {
  eq(actual.length, expected.length, `${label} count`);
  expected.forEach((t, i) => eq(actual[i], t, `${label} ${i}`));
};
same(all('h2'), [
  'Jak czytać wynik checklisty',
  'Kiedy agent AI nie jest potrzebny',
  'Dlaczego trzy warunki blokują start',
  'Jaki dowód potwierdza każdy punkt',
  'Przykład: pierwsza linia obsługi zgłoszeń serwisowych',
  'Co zrobić po ocenie',
], 'guide h2');
ok(guide.includes('<h2 id="ipm-ckl-guide-title"'), 'guide title id');
same(all('h3'), [
  'Punkt 6: właściciel biznesowy',
  'Punkt 9: jedno źródło prawdy',
  'Punkt 12: NDA, RODO i niezależność od dostawcy',
  'Przykład z wdrożenia',
], 'guide h3');
same(all('p'), [
  'Checklista ocenia jeden konkretny proces, a nie całą firmę. Jest dla właścicieli, zarządów i liderów operacyjnych, którzy rozważają pilotaż agenta AI i chcą najpierw sprawdzić, czy proces, dane i odpowiedzialność są gotowe.',
  'Agent AI to oprogramowanie, które nie tylko odpowiada na pytania, ale samo wykonuje kolejne kroki zadania: odczytuje dane, korzysta z systemów firmy i przekazuje sprawę dalej w ustalonych granicach.',
  'Jeśli każdy krok da się opisać regułą, zwykła automatyzacja będzie prostsza i bardziej przewidywalna. Agent ma sens, gdy trzeba zinterpretować treść sprawy i wybrać jedną z kilku dozwolonych ścieżek.',
  'Gdy agent popełni błąd, ktoś musi zdecydować, czy poprawić wytyczne, ograniczyć zakres czy go zatrzymać. Bez osoby rozliczanej z wyniku ta decyzja krąży między IT, wykonawcą i działem, a błąd się powtarza.',
  'Agent opiera się na tym, do czego ma dostęp. Jeśli cena w CRM różni się od cennika na dysku, może podać klientowi nieaktualną i nie zasygnalizować sprzeczności.',
  'Zasady pracy na danych trzeba ustalić przed testami, bo już wtedy do narzędzia mogą trafić prawdziwe dane klientów. Warto też od początku wiedzieć, jak zmienić model lub dostawcę bez budowania procesu od nowa. Przy ocenie gotowych narzędzi pomoże checklista RODO dla MŚP wdrażających AI (UODO, plik DOCX).',
  'Zaznacz punkt dopiero wtedy, gdy potrafisz pokazać dowód. „Wszyscy to wiedzą” nim nie jest.',
  'Przykład hipotetyczny. Pokazuje sposób oceny i nie opisuje konkretnego klienta.',
  'Firma serwisowa chce, żeby agent klasyfikował zgłoszenia i przygotowywał szkice odpowiedzi. Zespół zaznacza 12 z 16 punktów. Brakuje opiekuna agenta (7), jednego źródła prawdy (9), stanu wyjściowego KPI (14) i kontroli eskalacji (15).',
  'Wynik 12 z 16 wygląda dobrze, ale status to STOP. Instrukcje serwisowe krążą w trzech wersjach i nikt nie wskazał obowiązującej, więc punkt 9 blokuje start.',
  'Po wyznaczeniu jednej bazy instrukcji firma ma 13 punktów i status WARUNKOWO. Gdy wskaże jeszcze opiekuna agenta, zmierzy obecny czas odpowiedzi i ustali cel pilotażu, ma 15 punktów i status GO. Ostatni punkt, kontrolę eskalacji, planuje przed startem pilotażu.',
  'W firmie handlowo-serwisowej uporządkowanie wiedzy i automatyzacja pierwszej linii skróciły czas reakcji z 24 godzin do kilku minut. Satysfakcja klientów wzrosła o 40%, a awaryjność spadła o 25%. To wynik jednego wdrożenia, a nie obietnica.',
  'Zobacz też opis wdrożenia: automatyzacja pierwszej linii obsługi technicznej.',
  'Jeśli brakuje wielu punktów, zacznij od przeglądu procesów i danych albo umów bezpłatną konsultację. O pierwszych krokach z AI w małej i średniej firmie pisze też PARP.',
  'Autor: Krzysztof Fiedorowicz, założyciel InnovaPM, ponad 20 lat doświadczenia w projektach strategicznych, PMO i wdrożeniach technologii. Aktualizacja: 29 grudnia 2026.',
], 'guide p');
same(all('li'), [
  'Zapisz wynik jako PDF i omów go z osobą, która odpowiada za proces.',
  'Każdemu brakującemu punktowi przypisz właściciela i termin. Zacznij od warunków STOP.',
  'Oceń proces ponownie, zanim podpiszesz umowę z wykonawcą.',
], 'guide li');
ok(/<p class="ipm-ckl-guide__note">/.test(guide), 'example note class');
ok(/<p class="ipm-ckl-guide__author">/.test(guide), 'author class');
ok(guide.includes('<time datetime="2026-12-29">29 grudnia 2026</time>'), 'author time');
same(all('caption'), [
  'Progi wyniku i następny krok',
  'Dobór rozwiązania do sytuacji',
  'Dowody dla 16 kryteriów',
], 'table caption');
const tables = [...guide.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/g)].map((m) => m[0]);
eq(tables.length, 3, 'guide tables');
const rowsOf = (table = '') => [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => m[1]);
const rows = rowsOf(tables[0]);
const cells = (r) => [...r.matchAll(/<(th|td)\b([^>]*)>([\s\S]*?)<\/\1>/g)];
const COLS = ['Wynik', 'Status', 'Co to znaczy', 'Następny krok'];
const TABLE = [
  ['1–7 punktów', 'STOP', 'Brakuje podstaw po stronie procesu, danych lub odpowiedzialności.', 'Uporządkuj przebieg procesu, źródło danych i role, zanim wybierzesz narzędzie.'],
  ['8–15 punktów bez kompletu warunków STOP', 'STOP', 'Co najmniej jeden warunek krytyczny nie jest spełniony. Suma punktów tego nie zmienia.', 'Domknij punkt 6, 9 lub 12 i oceń proces ponownie.'],
  ['8–13 punktów z kompletem warunków STOP', 'WARUNKOWO', 'Fundamenty są, ale zostały luki, które mogą podnieść koszt pilotażu.', 'Uzupełnij braki, zwłaszcza opiekuna agenta (7), stan wyjściowy KPI (14) i eskalacje (15).'],
  ['14–16 punktów z kompletem warunków STOP', 'GO', 'Proces jest gotowy na kontrolowany pilotaż.', 'Uruchom ograniczony pilotaż na 4–8 tygodni z ustalonym progiem decyzji.'],
];
eq(rows.length, 5, 'table rows');
eq(cells(rows[0] || '').map((c) => plain(c[3])).join('|'), COLS.join('|'), 'table head');
ok(cells(rows[0] || '').every((c) => c[1] === 'th' && c[2].includes('scope="col"')), 'column headers scope');
TABLE.forEach((expected, i) => {
  const row = cells(rows[i + 1] || '');
  eq(row.map((c) => plain(c[3])).join('|'), expected.join('|'), `table row ${i}`);
  eq(row[0]?.[1], 'th', `row ${i} header cell`);
  ok(row[0]?.[2].includes('scope="row"'), `row ${i} scope`);
  row.forEach((c, j) => ok(c[2].includes(`data-label="${COLS[j]}"`), `row ${i} data-label ${j}`));
  const tone = { STOP: 'stop', WARUNKOWO: 'warn', GO: 'go' }[expected[1]];
  ok(row[1]?.[3].includes(`<span class="ipm-ckl-pill is-${tone}">${expected[1]}</span>`), `row ${i} pill`);
});
const WHEN_AGENT = [
  ['Stałe kroki i uporządkowane dane, np. przepisanie zamówienia do ERP', 'Automatyzacja regułowa'],
  ['Pytania, na które odpowiada zatwierdzona baza wiedzy', 'Asystent lub chatbot'],
  ['Różne treści zgłoszeń, kilka źródeł danych i kilka możliwych działań', 'Agent AI z nadzorem człowieka'],
  ['Każda sprawa jest inna, a błędu nie da się cofnąć', 'Decyzja człowieka, AI najwyżej przygotowuje materiał'],
];
const EVIDENCE = [
  ['1. Wąskie gardło', 'Liczba spraw i czas oczekiwania z ostatniego miesiąca'],
  ['2. Cały proces', 'Mapa od wpływu sprawy do zamknięcia, sprawdzona z wykonawcami'],
  ['3. Wyjątki', 'Lista wyjątków i ich udział w próbce spraw'],
  ['4. Gotowe czy własne', 'Krótkie porównanie co najmniej dwóch rozwiązań'],
  ['5. Zarząd', 'Decyzja z nazwiskiem sponsora i budżetem pilotażu'],
  ['6. Właściciel biznesowy (STOP)', 'Jedno nazwisko i wskaźnik, z którego ta osoba jest rozliczana'],
  ['7. Opiekun agenta', 'Zakres zadań, czas w tygodniu i prawo do wstrzymania'],
  ['8. Zmiana ról', 'Opis nowych zadań omówiony z zespołem'],
  ['9. Źródło prawdy (STOP)', 'Lista obowiązujących dokumentów i systemów z właścicielami'],
  ['10. Rejestr decyzji', 'Przykładowy zapis: dane wejściowe, działanie, podstawa'],
  ['11. Wycofanie', 'Procedura przejęcia sprawy, sprawdzona na próbie'],
  ['12. NDA, RODO, dostawca (STOP)', 'Spisane zasady danych, warunki umowy i sposób zmiany dostawcy'],
  ['13. Stopniowa autonomia', 'Lista działań: samodzielne, po akceptacji, zakazane'],
  ['14. KPI', 'Pomiar sprzed startu i cel na koniec pilotażu'],
  ['15. Zator decyzyjny', 'Limit czasu akceptacji i osoba zastępująca'],
  ['16. Ekonomia', 'Koszt zamkniętej sprawy oraz progi: skalujemy, korygujemy, zamykamy'],
];
for (const [table, cols, expected] of [
  [tables[1], ['Sytuacja', 'Od czego zacząć'], WHEN_AGENT],
  [tables[2], ['Punkt', 'Dowód'], EVIDENCE],
]) {
  const [head = '', ...body] = rowsOf(table).map(cells);
  eq((head || []).map((x) => plain(x[3])).join('|'), cols.join('|'), `${cols[0]} table head`);
  eq(body.length, expected.length, `${cols[0]} table rows`);
  expected.forEach((want, i) => {
    const row = body[i] || [];
    eq(row.map((x) => plain(x[3])).join('|'), want.join('|'), `${cols[0]} row ${i}`);
    ok(row[0]?.[1] === 'th' && row[0][2].includes('scope="row"'), `${cols[0]} row ${i} scope`);
    row.forEach((x, j) => ok(x[2].includes(`data-label="${cols[j]}"`), `${cols[0]} row ${i} data-label ${j}`));
  });
}
eq(EVIDENCE.filter(([n]) => n.includes('(STOP)')).map(([n]) => parseInt(n, 10)).join(), '6,9,12', 'evidence STOP rows match the tool');

const anchors = [...guide.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]);
const hrefOf = (a) => a.match(/href="([^"]*)"/)?.[1];
eq(anchors.map(hrefOf).join(' '), [
  'https://uodo.gov.pl/pl/file/7876',
  '/#wdrozenia',
  '/#uslugi',
  '/?priorytet=ai#kontakt',
  'https://www.parp.gov.pl/component/content/article/90973:sztuczna-inteligencja-w-msp-od-czego-zaczac-aby-nie-popelnic-kosztownych-bledow',
  '/#o-mnie',
  '/?priorytet=ai#kontakt',
].join(' '), 'guide links');
for (const a of anchors) {
  const href = hrefOf(a);
  eq(a.includes('target="_blank" rel="noreferrer"'), href.startsWith('https://'), `external attrs ${href}`);
}
for (const [href, key] of [['/#wdrozenia', 'home_wdrozenia'], ['/#uslugi', 'home_uslugi'], ['/#o-mnie', 'home_o_mnie']]) {
  ok(anchors.some((a) => hrefOf(a) === href && a.includes(`data-ckl-link="${key}"`)), `data-ckl-link ${key}`);
}
ok(anchors.some((a) => hrefOf(a) === '/?priorytet=ai#kontakt' && a.includes('data-cta-location="checklist_guide"')), 'consultation link location');
const endCta = guide.slice(guide.indexOf('ipm-ckl-cta--end'));
ok(guide.indexOf('ipm-ckl-cta--end') > guide.indexOf('ipm-ckl-guide__author'), 'end CTA closes the guide');
ok(endCta.includes('<strong>Masz wynik i nie wiesz, od którego punktu zacząć?</strong>') && endCta.includes('<span>Przyślij wynik checklisty przed rozmową. W 30 minut wskażę, który brak domknąć najpierw i czy pilotaż ma dziś sens. Bezpłatnie, także wtedy, gdy odpowiedź brzmi „jeszcze nie”.</span>'), 'end CTA copy');
ok(/<a href="\/\?priorytet=ai#kontakt"[^>]*data-cta-location="checklist_end">Omów wynik z Człowiekiem →<\/a>/.test(endCta), 'end CTA link and location');
ok(js.includes('[data-ckl-link]') && js.includes("cta_location: 'checklist_guide'"), 'checklist.js handles data-ckl-link');

// Example in the copy agrees with the scoring logic.
const ex = allIds.filter((id) => ![7, 9, 14, 15].includes(id));
eq(C.evaluate(ex).score, 12, 'example 12');
eq(C.evaluate(ex).tone, 'stop', 'example 12 stop');
eq(C.evaluate([...ex, 9]).score, 13, 'example 13');
eq(C.evaluate([...ex, 9]).tone, 'warn', 'example 13 warn');
eq(C.evaluate([...ex, 9, 7, 14]).score, 15, 'example 15');
eq(C.evaluate([...ex, 9, 7, 14]).tone, 'go', 'example 15 go');

ok(/body\.ipm-ckl-printing \.ipm-ckl-guide\s*[,{][^}]*display:\s*none !important/.test(css), 'guide hidden in print');
ok(/\.ipm-ckl,\s*\.ipm-ckl-guide\s*\{[^}]*--ipm-ckl-go:/.test(css), 'status colours available in guide');

function jpegSize(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  for (let i = 2; i + 9 < buf.length;) {
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xc3) return `${buf.readUInt16BE(i + 7)}x${buf.readUInt16BE(i + 5)}`;
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}
try {
  const og = readFileSync(resolve(root, 'assets/og-checklista-agent-ai.jpg'));
  eq(jpegSize(og), '1200x630', 'OG image size');
  ok(og.length <= 200 * 1024, 'OG image up to 200 KB');
} catch (e) {
  errors.push(`OG image: ${e.message}`);
}
ok(/<loc>https:\/\/innova\.pm\/know-how\/checklista-agent-ai\/<\/loc>\s*<lastmod>2026-12-29<\/lastmod>/.test(read('sitemap.xml')), 'sitemap lastmod');

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log('Checklist check passed.');
