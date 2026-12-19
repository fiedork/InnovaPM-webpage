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
const ALLOWED_ADDED_TEXT = [
  '+40%', 'satysfakcji klienta',
  '3 mies.', 'do gotowego MVP',
  '3 mln zł', 'finansowania na kluczowe projekty B+R',
  'Interaktywne narzędzie',
  'Checklista: czy proces w Twojej firmie jest gotowy na agenta AI?',
  'Sprawdź w 10 minut →',
];
const ALLOWED_NEW_I18N_KEYS = [
  'cases.c1_stat_val', 'cases.c1_stat_lbl',
  'cases.c2_stat_val', 'cases.c2_stat_lbl',
  'cases.c3_stat_val', 'cases.c3_stat_lbl',
  'ckl.teaser_eyebrow', 'ckl.teaser_title', 'ckl.teaser_btn',
];
const STAT_CAPTIONS = {
  'cases.c1_stat_val': { pl: '+40%', en: '+40%' },
  'cases.c1_stat_lbl': { pl: 'satysfakcji klienta', en: 'customer satisfaction' },
  'cases.c2_stat_val': { pl: '3 mies.', en: '3 months' },
  'cases.c2_stat_lbl': { pl: 'do gotowego MVP', en: 'to a ready MVP' },
  'cases.c3_stat_val': { pl: '3 mln zł', en: 'PLN 3M' },
  'cases.c3_stat_lbl': { pl: 'finansowania na kluczowe projekty B+R', en: 'funding for key R&D projects' },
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
  const { missing, extra } = diffWords(expected.words, current.words, allowedForPage);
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

    // Task 7: stat captions exist with exact PL text in index.html and exact EN text in home.js
    const enBlockSource = homeJs.match(/\bvar\s+EN\s*=\s*\{([\s\S]*?)\n\s*\};/)[1];
    for (const [key, { pl, en }] of Object.entries(STAT_CAPTIONS)) {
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
    const fontHref = [...indexHtml.matchAll(/<link[^>]+href="(https:\/\/fonts\.googleapis\.com\/css2[^"]*)"/g)].map((m) => m[1]);
    if (fontHref.length === 0) {
      errors.push('index.html: Google Fonts stylesheet link missing');
    }
    for (const href of fontHref) {
      if (!href.includes('family=Manrope')) errors.push('index.html: Google Fonts URL must request family=Manrope');
      if (href.includes('family=Inter')) errors.push('index.html: Google Fonts URL must not request family=Inter');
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
    const fonts = [...head.matchAll(/<link[^>]+href="(https:\/\/fonts\.googleapis\.com\/css2[^"]*)"/g)].map((m) => m[1]);
    if (fonts.length === 0) errors.push(`${page}: Google Fonts stylesheet link missing`);
    for (const href of fonts) {
      if (!href.includes('family=Manrope')) errors.push(`${page}: Google Fonts URL must request family=Manrope`);
      if (href.includes('family=Inter')) errors.push(`${page}: Google Fonts URL must not request family=Inter`);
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
    const fonts = [...head.matchAll(/<link[^>]+href="(https:\/\/fonts\.googleapis\.com\/css2[^"]*)"/g)].map((m) => m[1]);
    if (fonts.length === 0) errors.push(`${page}: Google Fonts stylesheet link missing`);
    for (const href of fonts) {
      if (!href.includes('family=Manrope')) errors.push(`${page}: Google Fonts URL must request family=Manrope`);
      if (href.includes('family=Inter')) errors.push(`${page}: Google Fonts URL must not request family=Inter`);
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
