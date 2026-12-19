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
ok(/<meta name="robots" content="index,follow"/.test(page), 'checklist subpage has robots index,follow');
ok(!/http-equiv="refresh"/.test(page) && !/location\.replace/.test(page), 'checklist subpage is not a redirect');
ok(
  page.includes('/assets/checklist.css?v=20261219') && page.includes('<script src="/assets/checklist.js?v=20261219" defer></script>'),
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

const css = read('assets/checklist.css').replace(/\/\*[\s\S]*?\*\//g, '');
const FOREIGN_OK = new Set(['checklista-agent-ai', 'cookie-banner', 'ipm-page']);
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
ok(js.includes("createElement('h2')") && !js.includes("createElement('h3')"), "checklist.js creates pillar titles with createElement('h2')");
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
ok(/body\.ipm-ckl-printing/.test(css) && /@media print/.test(css), 'checklist.css defines body.ipm-ckl-printing @media print rules');
ok(!js.includes("getElementById('challenge')"), 'checklist.js no longer preselects #challenge');
ok(
  js.includes("ta.style.top = '0'") &&
    js.includes("ta.style.left = '0'") &&
    js.includes('preventScroll: true'),
  'checklist.js fallbackCopy pins fixed textarea at 0,0 and prevents scroll on focus',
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
  ok(read(f).includes('analytics.js?v=20261219'), `${f}: references analytics.js?v=20261219`);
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
ok(
  page.includes('<meta property="og:title" content="Czy proces w Twojej firmie jest gotowy na agenta AI? | InnovaPM">'),
  'checklist subpage og:title',
);
ok(
  page.includes('<meta property="og:image" content="https://innova.pm/assets/innova-og.jpg">'),
  'checklist subpage og:image',
);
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
  ok(read(f).includes('site.css?v=20261219'), `${f}: references site.css?v=20261219`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log('Checklist check passed.');
