import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';

export const BASELINE_COMMIT = '507a112';
export const PAGES = [
  'index.html',
  'cross-media/index.html',
  'cross-media/en/index.html',
  '404.html',
  'polityka-prywatnosci/index.html',
];

const ENTITY_MAP = {
  amp: '&',
  nbsp: ' ',
  quot: '"',
  '#39': "'",
  lt: '<',
  gt: '>',
};

/** Decode the HTML entities defined in the refresh baseline contract. */
export function decodeEntities(text) {
  return text.replace(/&(amp|nbsp|quot|#39|lt|gt);/g, (_, name) => ENTITY_MAP[name]);
}

/** Decode entities and collapse whitespace into single spaces. */
export function normalizeSpace(text) {
  return decodeEntities(text).replace(/\s+/g, ' ').trim();
}

/** Strip HTML comments, script blocks, and style blocks from an HTML document. */
export function stripNonMarkupBlocks(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ');
}

function getAttrValue(attrs, attrName) {
  const match = attrs.match(new RegExp(`\\b${attrName}="([^"]*)"`));
  return match ? normalizeSpace(match[1]) : '';
}

/** Extract words, ids, i18n map, CTA attributes, and cta-primary count from an HTML document. */
export function extractPageData(html) {
  const stripped = stripNonMarkupBlocks(html);
  const visibleText = decodeEntities(stripped.replace(/<[^>]+>/g, ' '));
  const words = visibleText.trim().split(/\s+/).filter(Boolean).sort();

  const ids = [...new Set([...stripped.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]))].sort();
  const ctaLocations = [
    ...new Set([...stripped.matchAll(/\bdata-cta(?:-location)?="([^"]+)"/g)].map((m) => m[1])),
  ].sort();
  const conversionCtas = [
    ...stripped.matchAll(/\bdata-conversion-cta=(?:"([^"]*)"|'([^']*)')/g),
  ]
    .map((m) => normalizeSpace(m[1] ?? m[2] ?? ''))
    .filter(Boolean)
    .sort();

  let ctaPrimaryCount = 0;
  for (const tagMatch of stripped.matchAll(/<[a-zA-Z][a-zA-Z0-9-]*\b([^>]*)>/g)) {
    const classMatch = tagMatch[1].match(/\bclass=(?:"([^"]*)"|'([^']*)')/);
    if (!classMatch) continue;
    const classes = (classMatch[1] ?? classMatch[2] ?? '').trim().split(/\s+/);
    if (classes.includes('cta-primary')) {
      ctaPrimaryCount += 1;
    }
  }

  const i18nEntries = new Map();
  const i18nElements = [];

  for (const match of stripped.matchAll(
    /<([a-zA-Z0-9-]+)\b([^>]*\bdata-i18n="([^"]+)"[^>]*)>([\s\S]*?)<\/\1>/g,
  )) {
    const [, , , key, inner] = match;
    i18nElements.push({ key, inner });
    i18nEntries.set(key, normalizeSpace(inner));
  }

  for (const match of stripped.matchAll(/<[^>]*\bdata-i18n-placeholder="([^"]+)"[^>]*>/g)) {
    const [tag, key] = match;
    i18nEntries.set(`ph:${key}`, getAttrValue(tag, 'placeholder'));
  }

  for (const match of stripped.matchAll(/<[^>]*\bdata-i18n-aria="([^"]+)"[^>]*>/g)) {
    const [tag, key] = match;
    i18nEntries.set(`aria:${key}`, getAttrValue(tag, 'aria-label'));
  }

  const i18n = Object.fromEntries(
    [...i18nEntries.entries()].sort(([a], [b]) => a.localeCompare(b)),
  );

  return { words, ids, i18n, ctaLocations, conversionCtas, ctaPrimaryCount, i18nElements };
}

/** Safely evaluate cross-media/translations.js and return the dictionary object. */
export function loadCrossMediaDictionary(translationsSource) {
  const sandbox = { window: {} };
  vm.runInNewContext(translationsSource, sandbox);
  if (!sandbox.window.crossMediaEnglish || typeof sandbox.window.crossMediaEnglish !== 'object') {
    throw new Error('window.crossMediaEnglish was not defined by cross-media/translations.js');
  }
  return sandbox.window.crossMediaEnglish;
}

/** Return dictionary keys missing from cross-media HTML text nodes and attributes. */
export function findMissingCrossMediaKeys(html, dictionary) {
  const stripped = stripNonMarkupBlocks(html);
  const textNodes = new Set();
  for (const match of stripped.matchAll(/>([^<]+)</g)) {
    const normalized = normalizeSpace(match[1]);
    if (normalized) textNodes.add(normalized);
  }

  const attrValues = new Set();
  for (const match of stripped.matchAll(/=(?:"([^"]*)"|'([^']*)')/g)) {
    const normalized = normalizeSpace(match[1] ?? match[2] ?? '');
    if (normalized) attrValues.add(normalized);
  }

  const missing = [];
  for (const key of Object.keys(dictionary)) {
    const normalizedKey = key.replace(/\s+/g, ' ').trim();
    if (!textNodes.has(normalizedKey) && !attrValues.has(normalizedKey)) {
      missing.push(key);
    }
  }
  return missing.sort();
}

function readGitBlob(root, commit, relPath) {
  return execFileSync('git', ['show', `${commit}:${relPath}`], {
    cwd: root,
    encoding: 'utf8',
  });
}

function main() {
  const root = resolve(import.meta.dirname, '..');
  const baseline = {
    baselineCommit: BASELINE_COMMIT,
  };

  for (const page of PAGES) {
    const html = readGitBlob(root, BASELINE_COMMIT, page);
    const { words, ids, i18n, ctaLocations, conversionCtas, ctaPrimaryCount } = extractPageData(html);
    baseline[page] = { words, ids, i18n, ctaLocations, conversionCtas, ctaPrimaryCount };
  }

  const translationsSource = readGitBlob(root, BASELINE_COMMIT, 'cross-media/translations.js');
  const dictionary = loadCrossMediaDictionary(translationsSource);
  const crossMediaHtml = readGitBlob(root, BASELINE_COMMIT, 'cross-media/index.html');
  baseline.crossMediaKnownMissing = findMissingCrossMediaKeys(crossMediaHtml, dictionary);

  const outPath = resolve(root, 'scripts/fixtures/refresh-baseline.json');
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, `${JSON.stringify(baseline, null, 2)}\n`, 'utf8');

  console.log(
    `Generated ${outPath} (${PAGES.length} pages, index.html.i18n=${Object.keys(baseline['index.html'].i18n).length}, crossMediaKnownMissing=${baseline.crossMediaKnownMissing.length}).`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
