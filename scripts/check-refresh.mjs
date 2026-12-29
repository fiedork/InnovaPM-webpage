import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  PAGES,
  extractPageData,
  findMissingCrossMediaKeys,
  loadCrossMediaDictionary,
  stripNonMarkupBlocks,
} from './make-refresh-baseline.mjs';

// Task 7: stat captions on case studies (owner-approved new text)
// Decyzja właściciela 2026-12-29: bez imienia i nazwiska w leadzie hero (zostaje w FAQ, kontakcie i klauzuli)
const REMOVED_WORDS = {
  'cross-media/index.html': ['(Krzysztof', 'Fiedorowicz)'],
  'cross-media/en/index.html': ['(Krzysztof', 'Fiedorowicz)'],
};
const ALLOWED_ADDED_TEXT = [
  '+40%', 'satysfakcji klienta',
  '3 mies.', 'do gotowego MVP',
  '3 mln zł', 'finansowania na kluczowe projekty B+R',
  'Interaktywne narzędzie',
  'Checklista agenta AI: czy proces w Twojej firmie jest gotowy?',
  'Checklista agenta AI',
  'Checklista agenta AI',
  'Checklista agenta AI',
  'Sprawdź w 10 minut →',
  // SEO etap 2: opisy usług i linki do checklisty (teksty zaakceptowane 2026-12-22)
  'Doradztwo strategiczne i PMO',
  'Automatyzacja procesów i wdrożenia AI',
  'Dotacje na innowacje i ulga B+R',
  'Szkolenia z AI i PM, interim management',
  'Sprawdź, czy proces jest gotowy na agenta AI',
  'Oceń podobny proces w swojej firmie',
  // Harmonogram w hero (wariant A „Portfel”, wybór właściciela 2026-12-29)
  'Tydzień',
];
const ALLOWED_NEW_I18N_KEYS = [
  'cases.c1_stat_val', 'cases.c1_stat_lbl',
  'cases.c2_stat_val', 'cases.c2_stat_lbl',
  'cases.c3_stat_val', 'cases.c3_stat_lbl',
  'ckl.teaser_eyebrow', 'ckl.teaser_title', 'ckl.teaser_btn',
  'nav.checklist',
  'services.s1_sub', 'services.s2_sub', 'services.s3_sub', 'services.s4_sub',
  'services.s2_link', 'cases.c1_link',
  'hero.plan_unit',
];
const EXACT_COPY = {
  'cases.c1_stat_val': { pl: '+40%', en: '+40%' },
  'cases.c1_stat_lbl': { pl: 'satysfakcji klienta', en: 'customer satisfaction' },
  'cases.c2_stat_val': { pl: '3 mies.', en: '3 months' },
  'cases.c2_stat_lbl': { pl: 'do gotowego MVP', en: 'to a ready MVP' },
  'cases.c3_stat_val': { pl: '3 mln zł', en: 'PLN 3M' },
  'cases.c3_stat_lbl': { pl: 'finansowania na kluczowe projekty B+R', en: 'funding for key R&D projects' },
  'services.s1_sub': { pl: 'Doradztwo strategiczne i PMO', en: 'Strategy consulting and PMO' },
  'services.s2_sub': { pl: 'Automatyzacja procesów i wdrożenia AI', en: 'Process automation and AI implementation' },
  'services.s3_sub': { pl: 'Dotacje na innowacje i ulga B+R', en: 'Innovation grants and R&D tax relief' },
  'services.s4_sub': { pl: 'Szkolenia z AI i PM, interim management', en: 'AI and PM training, interim management' },
  'services.s2_link': { pl: 'Sprawdź, czy proces jest gotowy na agenta AI', en: 'Check if your process is ready for an AI agent (in Polish)' },
  'hero.plan_unit': { pl: 'Tydzień', en: 'Week' },
  'cases.c1_link': { pl: 'Oceń podobny proces w swojej firmie', en: 'Assess a similar process in your company (in Polish)' },
};

const root = resolve(import.meta.dirname, '..');
const fixturePath = resolve(root, 'scripts/fixtures/refresh-baseline.json');
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8'));
const errors = [];

function countOccurrences(items) {
  const counts = new Map();
  for (const item of items) {
    counts.set(item, (counts.get(item) || 0) + 1);
  }
  return counts;
}

function diffWords(expectedWords, currentWords, allowedPhrases) {
  const expectedCounts = countOccurrences(expectedWords);
  const currentCounts = countOccurrences(currentWords);
  const allowedCounts = new Map();

  for (const phrase of allowedPhrases) {
    for (const word of String(phrase).trim().split(/\s+/).filter(Boolean)) {
      allowedCounts.set(word, (allowedCounts.get(word) || 0) + 1);
    }
  }

  const missing = [];
  const extra = [];
  const allWords = new Set([...expectedCounts.keys(), ...currentCounts.keys()]);

  for (const word of [...allWords].sort()) {
    const exp = expectedCounts.get(word) || 0;
    const cur = currentCounts.get(word) || 0;
    if (cur < exp) {
      for (let i = 0; i < exp - cur; i += 1) missing.push(word);
    } else if (cur > exp) {
      const allowed = allowedCounts.get(word) || 0;
      const surplus = cur - exp - allowed;
      for (let i = 0; i < surplus; i += 1) extra.push(word);
    }
  }

  return { missing, extra };
}

function formatPreview(items, max = 20) {
  const slice = items.slice(0, max).join(', ');
  return items.length > max ? `${slice} (+${items.length - max} more)` : slice;
}

function extractHomeEnKeys(homeJsSource) {
  const enBlock = homeJsSource.match(/\bvar\s+EN\s*=\s*\{([\s\S]*?)\n\s*\};/);
  if (!enBlock) {
    throw new Error('Could not locate var EN = { ... } in assets/home.js');
  }
  return new Set([...enBlock[1].matchAll(/^\s*['"]([^'"]+)['"]\s*:/gm)].map((m) => m[1]));
}

const allowedNewKeys = new Set(ALLOWED_NEW_I18N_KEYS);
const pageHtmlCache = new Map();

for (const page of PAGES) {
  const expected = fixture[page];
  if (!expected) {
    errors.push(`Fixture missing baseline entry for ${page}`);
    continue;
  }

  const html = readFileSync(resolve(root, page), 'utf8');
  pageHtmlCache.set(page, html);
  const current = extractPageData(html);

  const allowedForPage = page === 'index.html' ? ALLOWED_ADDED_TEXT : [];
  const expectedWords = [...expected.words];
  for (const word of REMOVED_WORDS[page] ?? []) {
    const at = expectedWords.indexOf(word);
    if (at < 0) errors.push(`${page}: removed word not in baseline: ${word}`);
    else expectedWords.splice(at, 1);
  }
  const { missing, extra } = diffWords(expectedWords, current.words, allowedForPage);
  if (missing.length > 0) {
    errors.push(`${page}: missing words (${missing.length}): ${formatPreview(missing)}`);
  }
  if (extra.length > 0) {
    errors.push(`${page}: extra words (${extra.length}): ${formatPreview(extra)}`);
  }

  const currentIds = new Set(current.ids);
  const missingIds = expected.ids.filter((id) => !currentIds.has(id));
  if (missingIds.length > 0) {
    errors.push(`${page}: missing IDs: ${missingIds.join(', ')}`);
  }

  for (const [key, expectedText] of Object.entries(expected.i18n)) {
    if (!(key in current.i18n)) {
      errors.push(`${page}: missing i18n key '${key}'`);
    } else if (current.i18n[key] !== expectedText) {
      errors.push(
        `${page}: i18n text changed for '${key}' (expected ${JSON.stringify(expectedText)}, got ${JSON.stringify(current.i18n[key])})`,
      );
    }
  }

  for (const key of Object.keys(current.i18n)) {
    if (!(key in expected.i18n) && !allowedNewKeys.has(key)) {
      errors.push(`${page}: unexpected i18n key '${key}'`);
    }
  }

  if (page === 'index.html') {
    for (const key of ALLOWED_NEW_I18N_KEYS) {
      if (!(key in current.i18n) || !current.i18n[key]) {
        errors.push(`${page}: allowed new i18n key '${key}' is missing or empty`);
      }
    }

    const strippedIndex = stripNonMarkupBlocks(html);
    const totalDataI18nAttrs = [...strippedIndex.matchAll(/\bdata-i18n="([^"]+)"/g)].length;
    if (totalDataI18nAttrs !== current.i18nElements.length) {
      errors.push(
        `index.html: matched ${current.i18nElements.length} of ${totalDataI18nAttrs} [data-i18n] elements (check for unclosed or mismatched tags)`,
      );
    }

    for (const { key, inner } of current.i18nElements) {
      if (inner.includes('<')) {
        errors.push(`index.html: [data-i18n="${key}"] must not contain child elements ('<')`);
      }
    }

    const homeJs = readFileSync(resolve(root, 'assets/home.js'), 'utf8');
    const enKeys = extractHomeEnKeys(homeJs);

    // Task 7 i SEO etap 2: nowe teksty exist with exact PL text in index.html and exact EN text in home.js
    const enBlockSource = homeJs.match(/\bvar\s+EN\s*=\s*\{([\s\S]*?)\n\s*\};/)[1];
    for (const [key, { pl, en }] of Object.entries(EXACT_COPY)) {
      if (current.i18n[key] !== pl) {
        errors.push(`index.html: ${key} must be ${JSON.stringify(pl)} (got ${JSON.stringify(current.i18n[key])})`);
      }
      const enMatch = enBlockSource.match(new RegExp(`^\\s*['"]${key.replace('.', '\\.')}['"]\\s*:\\s*(['"])(.*)\\1\\s*,?\\s*$`, 'm'));
      const enValue = enMatch ? enMatch[2].replace(/\\(['"])/g, '$1') : undefined;
      if (enValue !== en) {
        errors.push(`assets/home.js: EN ${key} must be ${JSON.stringify(en)} (got ${JSON.stringify(enValue)})`);
      }
    }
    for (const key of Object.keys(current.i18n)) {
      const dictKey = key.replace(/^(?:ph|aria):/, '');
      if (!enKeys.has(dictKey)) {
        errors.push(`assets/home.js: EN dictionary missing '${dictKey}'`);
      }
    }
  }

  const currentCtas = new Set(current.ctaLocations);
  const missingCtas = expected.ctaLocations.filter((loc) => !currentCtas.has(loc));
  if (missingCtas.length > 0) {
    errors.push(`${page}: missing CTA locations: ${missingCtas.join(', ')}`);
  }

  if (!Array.isArray(expected.conversionCtas) || typeof expected.ctaPrimaryCount !== 'number') {
    errors.push(`Fixture missing conversionCtas/ctaPrimaryCount for ${page}`);
  } else {
    const expectedConvCounts = countOccurrences(expected.conversionCtas);
    const currentConvCounts = countOccurrences(current.conversionCtas);
    const missingConvCtas = [];
    for (const [val, expCount] of expectedConvCounts.entries()) {
      const curCount = currentConvCounts.get(val) || 0;
      for (let i = 0; i < expCount - curCount; i += 1) {
        missingConvCtas.push(val);
      }
    }
    if (missingConvCtas.length > 0) {
      errors.push(`${page}: missing data-conversion-cta values: ${missingConvCtas.join(', ')}`);
    }

    if (current.ctaPrimaryCount < expected.ctaPrimaryCount) {
      errors.push(
        `${page}: expected at least ${expected.ctaPrimaryCount} elements with class 'cta-primary', found ${current.ctaPrimaryCount}`,
      );
    }
  }
}

// --- SEO etap 2: Manrope z własnej domeny, bez Google Fonts ---
{
  const FONT_FILES = ['manrope-latin.woff2', 'manrope-latin-ext.woff2'];
  const FONT_SHA256 = {
    'manrope-latin.woff2': '8bd97e6bbbc1f602a8f791530eed1064c9a357d5731bbc76e3fc587fb068728f',
    'manrope-latin-ext.woff2': '27eccb1f8944bc26f6511601bac9284786feb5e5bbb0c8035ff09ac63aaf7c52',
  };
  const UNICODE_RANGES = {
    'manrope-latin.woff2': 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    'manrope-latin-ext.woff2': 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
  };
  // strona -> prefiks ścieżki do fontów (404 działa pod dowolnym adresem, więc od korzenia)
  const FONT_PAGES = {
    'index.html': './assets/fonts/',
    '404.html': '/assets/fonts/',
    'polityka-prywatnosci/index.html': '/assets/fonts/',
    'know-how/checklista-agent-ai/index.html': '/assets/fonts/',
    'cross-media/index.html': '../assets/fonts/',
    'cross-media/en/index.html': '../../assets/fonts/',
  };
  const ALL_HTML = [...Object.keys(FONT_PAGES), 'know-how/index.html', 'polityka-prywatności/index.html'];
  const read = (rel) => readFileSync(resolve(root, rel), 'utf8');

  for (const file of [...ALL_HTML, 'assets/site.css', '_headers']) {
    const host = read(file).match(/fonts\.(googleapis|gstatic)\.com/);
    if (host) errors.push(`${file}: must not reference ${host[0]}`);
  }

  for (const file of [...ALL_HTML, '_headers']) {
    const text = read(file);
    const csp = file === '_headers'
      ? text.match(/^\s*Content-Security-Policy:\s*(.+)$/m)?.[1]
      : text.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/)?.[1];
    if (!csp) continue; // obecność CSP na stronach z treścią pilnuje check-site.mjs
    const fontSrc = csp.split(';').map((d) => d.trim()).filter((d) => d.startsWith('font-src '));
    if (fontSrc.length !== 1 || fontSrc[0] !== "font-src 'self'") {
      errors.push(`${file}: CSP must declare exactly "font-src 'self'"`);
    }
  }

  const faces = [...read('assets/site.css').matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]);
  if (faces.length !== 2) errors.push(`assets/site.css: expected 2 @font-face rules, found ${faces.length}`);
  for (const name of FONT_FILES) {
    const face = faces.find((body) => body.includes(`url("./fonts/${name}")`));
    if (!face) {
      errors.push(`assets/site.css: missing @font-face for ./fonts/${name}`);
    } else {
      for (const decl of ['font-family: "Manrope";', 'font-style: normal;', 'font-weight: 400 800;', 'font-display: swap;', 'format("woff2")', `unicode-range: ${UNICODE_RANGES[name]};`]) {
        if (!face.includes(decl)) errors.push(`assets/site.css: @font-face ${name} missing '${decl}'`);
      }
    }
    let hash = '';
    try {
      hash = createHash('sha256').update(readFileSync(resolve(root, 'assets/fonts', name))).digest('hex');
    } catch {
      // zgłoszone niżej
    }
    if (hash !== FONT_SHA256[name]) errors.push(`assets/fonts/${name}: missing or different from the approved file`);
  }
  try {
    if (!read('assets/fonts/OFL.txt').includes('SIL OPEN FONT LICENSE Version 1.1')) {
      errors.push('assets/fonts/OFL.txt: not the SIL Open Font License 1.1');
    }
  } catch {
    errors.push('assets/fonts/OFL.txt: missing');
  }

  for (const [page, prefix] of Object.entries(FONT_PAGES)) {
    const html = read(page);
    const head = html.slice(0, html.indexOf('</head>'));
    const preloads = [...head.matchAll(/<link\b[^>]*>/g)].map((m) => m[0])
      .filter((tag) => /\srel="preload"/.test(tag) && /\sas="font"/.test(tag));
    if (preloads.length !== 2) errors.push(`${page}: expected 2 font preloads, found ${preloads.length}`);
    for (const name of FONT_FILES) {
      const tag = preloads.find((t) => t.includes(`href="${prefix}${name}"`));
      if (!tag) {
        errors.push(`${page}: missing font preload href="${prefix}${name}"`);
      } else if (!/\stype="font\/woff2"/.test(tag) || !/\scrossorigin(?=[\s/>=])/.test(tag)) {
        errors.push(`${page}: font preload ${name} needs type="font/woff2" and crossorigin`);
      }
    }
  }
}

// --- Task 3: shared stylesheet, fonts, motion foundation (index.html) ---
const PALETTE = new Set([
  '#020617', '#0c2340', '#0f172a', '#475569', '#64748b', '#e2e8f0', '#f1f5f9',
  '#f7f5ef', '#ffffff', '#0369a1', '#075985', '#38bdf8', '#e0f2fe', '#94a3b8',
]);
const LEGACY_STYLESHEETS = [
  'index-445a0a2a.css',
  'card-system.css',
  'header-typography.css',
  'logo-lg.css',
  'responsive-layout.css',
  'conversion-ui.css',
  'business-lines.css',
];

{
  const indexHtml = pageHtmlCache.get('index.html');
  if (indexHtml) {
    for (const name of LEGACY_STYLESHEETS) {
      if (indexHtml.includes(name)) {
        errors.push(`index.html: legacy stylesheet '${name}' must not be linked`);
      }
    }
    if (!/<link\s+rel="stylesheet"\s+href="\.\/assets\/site\.css\?v=\d{8}"/.test(indexHtml)) {
      errors.push('index.html: missing <link rel="stylesheet" href="./assets/site.css?v=YYYYMMDD">');
    }
    if (!/<script\s+src="\.\/assets\/reveal\.js(?:\?v=\d+)?"\s+defer>\s*<\/script>/.test(indexHtml)) {
      errors.push('index.html: missing <script src="./assets/reveal.js" defer>');
    }
  }

  let siteCss = null;
  try {
    siteCss = readFileSync(resolve(root, 'assets/site.css'), 'utf8');
  } catch {
    errors.push('assets/site.css: file is missing');
  }
  if (siteCss !== null) {
    for (const token of [':focus-visible', 'prefers-reduced-motion: reduce', '[hidden]', '.hidden', 'overflow-wrap']) {
      if (!siteCss.includes(token)) errors.push(`assets/site.css: missing '${token}'`);
    }
    const cssNoComments = siteCss.replace(/\/\*[\s\S]*?\*\//g, '');
    const offPalette = new Set();
    for (const m of cssNoComments.matchAll(/#[0-9a-fA-F]{3,8}(?![\w-])/g)) {
      const hex = m[0].toLowerCase();
      if (!PALETTE.has(hex)) offPalette.add(hex);
    }
    if (offPalette.size > 0) {
      errors.push(`assets/site.css: colours outside the palette: ${[...offPalette].join(', ')}`);
    }
    if (/\bInter\b/.test(cssNoComments)) {
      errors.push('assets/site.css: must not reference the Inter font');
    }
  }
}

// --- Task 4: hero image contract, preload, fallback background ---
{
  const indexHtml = pageHtmlCache.get('index.html');
  if (indexHtml) {
    const imgTags = [...indexHtml.matchAll(/<img\b[^>]*>/g)].map((m) => ({ tag: m[0], at: m.index }));
    for (const { tag } of imgTags) {
      const label = (tag.match(/src="([^"]*)"/) || [])[1] || tag.slice(0, 60);
      for (const attr of ['alt', 'width', 'height']) {
        if (!new RegExp(`\\s${attr}="`).test(tag)) {
          errors.push(`index.html: <img ${label}> is missing ${attr}`);
        }
      }
    }

    const mainStart = indexHtml.indexOf('<main');
    const mainImgs = imgTags.filter(({ at }) => at > mainStart);
    if (mainImgs.length === 0) {
      errors.push('index.html: no <img> inside <main> (hero image missing)');
    } else {
      const [first, ...rest] = mainImgs;
      if (!/\sfetchpriority="high"/.test(first.tag)) {
        errors.push('index.html: first <img> in <main> must have fetchpriority="high"');
      }
      if (/\sloading="lazy"/.test(first.tag)) {
        errors.push('index.html: first <img> in <main> must not be loading="lazy"');
      }
      if (!/hero-\d+\.webp/.test(first.tag)) {
        errors.push('index.html: first <img> in <main> must be the hero photo (assets/photos/hero-*.webp)');
      }
      for (const { tag } of rest) {
        if (!/\sloading="lazy"/.test(tag)) {
          errors.push(`index.html: <img ${(tag.match(/src="([^"]*)"/) || [])[1] || ''}> after the hero must have loading="lazy"`);
        }
      }
    }

    const head = indexHtml.slice(0, indexHtml.indexOf('</head>'));
    const preload = [...head.matchAll(/<link\b[^>]*rel="preload"[^>]*>/g)].map((m) => m[0])
      .find((tag) => /as="image"/.test(tag) && /imagesrcset="[^"]*hero-\d+\.webp/.test(tag));
    if (!preload) {
      errors.push('index.html: head needs <link rel="preload" as="image" imagesrcset="…hero-*.webp…">');
    }
    if (/innova-hero\.webp/.test(indexHtml)) {
      errors.push('index.html: must no longer reference assets/innova-hero.webp');
    }
  }

  let siteCssHero = '';
  try {
    siteCssHero = readFileSync(resolve(root, 'assets/site.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  } catch {
    // missing file already reported above
  }
  const heroRule = [...siteCssHero.matchAll(/(^|\})\s*\.ipm-hero\s*\{([^}]*)\}/g)].map((m) => m[2]).join(';');
  if (!/background(-color)?\s*:/.test(heroRule)) {
    errors.push('assets/site.css: .ipm-hero rule must set a background-color (fallback when the photo fails)');
  }
}

// --- Task 9: /cross-media/ PL i EN na wspólnym arkuszu, bez starych arkuszy i Intera ---
{
  const CROSS_MEDIA_PAGES = [
    { page: 'cross-media/index.html', site: '../assets/site.css', reveal: '../assets/reveal.js' },
    { page: 'cross-media/en/index.html', site: '../../assets/site.css', reveal: '../../assets/reveal.js' },
  ];
  const OLD_CROSS_MEDIA_STYLESHEETS = [
    'cross-media.css',
    'business-lines.css',
    'header-typography.css',
    'responsive-layout.css',
  ];
  // Kontrakt JS (cross-media.js): te identyfikatory i selektory muszą istnieć na obu stronach
  const CROSS_MEDIA_JS_IDS = [
    'brief', 'brief-attachment', 'campaign-goal', 'navigation', 'language-toggle',
    'form-status', 'cookie-banner', 'cookie-accept', 'cookie-reject', 'cookie-settings',
  ];
  for (const { page, site, reveal } of CROSS_MEDIA_PAGES) {
    const html = pageHtmlCache.get(page);
    if (!html) continue;
    const head = html.slice(0, html.indexOf('</head>'));
    const escSite = site.replace(/[.]/g, '\\.');
    if (!new RegExp(`<link\\s+rel="stylesheet"\\s+href="${escSite}\\?v=\\d{8}"`).test(head)) {
      errors.push(`${page}: missing <link rel="stylesheet" href="${site}?v=YYYYMMDD">`);
    }
    for (const name of OLD_CROSS_MEDIA_STYLESHEETS) {
      if (head.includes(name)) errors.push(`${page}: stylesheet '${name}' must not be linked`);
    }
    if (/\bInter\b/.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) {
      errors.push(`${page}: must not reference the Inter font`);
    }
    if (/\.ipm-reveal|class="[^"]*\bipm-reveal\b/.test(html)
      && !new RegExp(`<script\\s+src="${reveal.replace(/[.]/g, '\\.')}(?:\\?v=\\d+)?"\\s+defer>\\s*</script>`).test(html)) {
      errors.push(`${page}: uses ipm-reveal but is missing <script src="${reveal}" defer>`);
    }
    if (!/<header\b[^>]*\bclass="[^"]*\bipm-header\b/.test(html)) errors.push(`${page}: header must use .ipm-header`);
    if (!/<footer\b[^>]*\bclass="[^"]*\bipm-footer\b/.test(html)) errors.push(`${page}: footer must use .ipm-footer`);
    if (!/<button\b[^>]*\bclass="[^"]*\bmenu-toggle\b[^"]*"/.test(html)) errors.push(`${page}: .menu-toggle button missing (cross-media.js)`);
    for (const id of CROSS_MEDIA_JS_IDS) {
      if (!new RegExp(`\\bid="${id}"`).test(html)) errors.push(`${page}: missing #${id} (cross-media.js contract)`);
    }
    for (const tag of html.match(/<img\b[^>]*>/g) || []) {
      for (const attr of ['alt', 'width', 'height']) {
        if (!new RegExp(`\\s${attr}="`).test(tag)) errors.push(`${page}: <img> missing ${attr}: ${tag.slice(0, 70)}`);
      }
    }
  }

  let css = '';
  try {
    css = readFileSync(resolve(root, 'assets/site.css'), 'utf8');
  } catch {
    // reported above
  }
  const cmAt = css.indexOf('/* ---------- Cross-media ---------- */');
  const reducedAt = css.lastIndexOf('@media (prefers-reduced-motion: reduce)');
  if (cmAt < 0) errors.push('assets/site.css: missing "/* ---------- Cross-media ---------- */" block');
  else if (reducedAt < cmAt) errors.push('assets/site.css: Cross-media block must come before the final reduced-motion block');
  if (cmAt >= 0) {
    const cmBlock = css.slice(cmAt, reducedAt).replace(/\/\*[\s\S]*?\*\//g, '');
    // stany ustawiane przez cross-media.js muszą mieć style: menu (.is-open), status formularza (data-state)
    for (const token of ['.is-open', '[data-state="success"]', '[data-state="error"]', '#language-toggle', '.ipm-btn:disabled']) {
      if (!css.includes(token)) errors.push(`assets/site.css: missing style for '${token}' (state set by cross-media scripts)`);
    }
    if (/blur\(|backdrop-filter|(?<![a-z])scale(?:3d|X|Y)?\(/.test(cmBlock)) {
      errors.push('assets/site.css: Cross-media block must not use blur/backdrop-filter/scale');
    }
  }
}

// --- Task 10: 404.html i polityka-prywatnosci/index.html na wspólnym arkuszu, Manrope, bez Intera ---
{
  const AUX_PAGES = ['404.html', 'polityka-prywatnosci/index.html'];
  for (const page of AUX_PAGES) {
    const html = pageHtmlCache.get(page);
    if (!html) continue;
    const head = html.slice(0, html.indexOf('</head>'));
    if (!/<link\s+rel="stylesheet"\s+href="\/assets\/site\.css\?v=\d{8}"/.test(head)) {
      errors.push(`${page}: missing <link rel="stylesheet" href="/assets/site.css?v=YYYYMMDD">`);
    }
    if (/\bInter\b/.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) {
      errors.push(`${page}: must not reference the Inter font`);
    }
    for (const tag of html.match(/<img\b[^>]*>/g) || []) {
      for (const attr of ['alt', 'width', 'height']) {
        if (!new RegExp(`\\s${attr}="`).test(tag)) errors.push(`${page}: <img> missing ${attr}: ${tag.slice(0, 70)}`);
      }
    }
  }

  const page404 = pageHtmlCache.get('404.html');
  if (page404) {
    if (!/\bipm-section--navy\b/.test(page404)) errors.push('404.html: must use .ipm-section--navy');
    if (!/\bipm-404\b/.test(page404)) errors.push('404.html: must use .ipm-404');
  }

  const privacy = pageHtmlCache.get('polityka-prywatnosci/index.html');
  if (privacy) {
    if (!/<header\b[^>]*\bclass="[^"]*\bipm-header\b/.test(privacy)) errors.push('polityka-prywatnosci/index.html: header must use .ipm-header');
    if (!/<footer\b[^>]*\bclass="[^"]*\bipm-footer\b/.test(privacy)) errors.push('polityka-prywatnosci/index.html: footer must use .ipm-footer');
    if (!/\bipm-doc\b/.test(privacy)) errors.push('polityka-prywatnosci/index.html: must use .ipm-doc');
  }

  let css = '';
  try {
    css = readFileSync(resolve(root, 'assets/site.css'), 'utf8');
  } catch {
    // reported above
  }
  const auxAt = css.indexOf('/* ---------- Strony pomocnicze (404, polityka) ---------- */');
  const reducedCommentAt = css.lastIndexOf('/* ---------- 14. Ruch ograniczony ---------- */');
  if (auxAt < 0) errors.push('assets/site.css: missing "/* ---------- Strony pomocnicze (404, polityka) ---------- */" block');
  else if (reducedCommentAt < auxAt) errors.push('assets/site.css: Strony pomocnicze block must come before the final reduced-motion block');
  if (auxAt >= 0 && reducedCommentAt > auxAt) {
    const auxBlock = css.slice(auxAt, reducedCommentAt).replace(/\/\*[\s\S]*?\*\//g, '');
    if (/blur\(|backdrop-filter|(?<![a-z])scale(?:3d|X|Y)?\(/.test(auxBlock)) {
      errors.push('assets/site.css: Strony pomocnicze block must not use blur/backdrop-filter/scale');
    }
  }
}

const translationsSource = readFileSync(resolve(root, 'cross-media/translations.js'), 'utf8');
const dictionary = loadCrossMediaDictionary(translationsSource);
const crossMediaHtml = pageHtmlCache.get('cross-media/index.html');
const knownMissing = new Set(fixture.crossMediaKnownMissing || []);
const missingTranslations = findMissingCrossMediaKeys(crossMediaHtml, dictionary).filter(
  (key) => !knownMissing.has(key),
);
if (missingTranslations.length > 0) {
  errors.push(
    `cross-media/index.html: missing translation keys (${missingTranslations.length}): ${formatPreview(missingTranslations.map((k) => JSON.stringify(k)))}`,
  );
}

if (errors.length > 0) {
  console.error(`Refresh check failed (${errors.length} issue${errors.length === 1 ? '' : 's'}):`);
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(
  `Refresh check passed (${PAGES.length} pages verified against ${fixture.baselineCommit}, ${Object.keys(fixture['index.html'].i18n).length} i18n keys, ${Object.keys(dictionary).length - knownMissing.size} cross-media keys).`,
);
