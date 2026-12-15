import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  PAGES,
  extractPageData,
  findMissingCrossMediaKeys,
  loadCrossMediaDictionary,
  stripNonMarkupBlocks,
} from './make-refresh-baseline.mjs';

// Populated in later tasks (e.g. Task 7 stat captions on case studies)
const ALLOWED_ADDED_TEXT = [];
const ALLOWED_NEW_I18N_KEYS = [];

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
