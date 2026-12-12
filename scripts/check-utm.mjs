import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  ALLOWED_MEDIUMS,
  ALLOWED_PATHS,
  LINKEDIN_PRESETS,
  SITE_ORIGIN,
  buildUtmUrl,
  getLinkedInPresetUrls,
  validateUtmParams,
} from './utm.mjs';

const root = resolve(import.meta.dirname, '..');
const utmScriptPath = resolve(root, 'scripts/utm.mjs');

const HTML_FILES = [
  'index.html',
  '404.html',
  'polityka-prywatnosci/index.html',
  'cross-media/index.html',
  'cross-media/en/index.html',
  'wiedza/diagnostyka-fazy-zero/index.html',
  'wiedza/wdrozenie-ai-msp/index.html',
  'wiedza/dotacje-feng-sciezka-smart/index.html',
  'wiedza/lekkie-pmo-msp/index.html',
];

const JS_FILES = [
  'assets/home.js',
  'assets/knowledge.js',
  'cross-media/cross-media.js',
];

function isInternalTarget(target) {
  const clean = target.replace(/&amp;/gi, '&').trim();
  if (!clean) return false;
  if (/^(mailto:|tel:|javascript:|data:)/i.test(clean)) return false;

  if (/^https?:\/\//i.test(clean)) {
    try {
      const { hostname } = new URL(clean);
      return (
        hostname === 'innova.pm' ||
        hostname === 'www.innova.pm' ||
        hostname === 'innovapm.pl' ||
        hostname === 'www.innovapm.pl' ||
        hostname.endsWith('.innova.pm')
      );
    } catch {
      return false;
    }
  }

  return true;
}

function containsUtmParam(text) {
  const decoded = text.replace(/&amp;/gi, '&');
  return /(?:[?&#]|^)utm_[a-z0-9_]*=/i.test(decoded) || /\butm_(?:source|medium|campaign|content|term|id)\b/i.test(decoded);
}

export function findInternalUtmViolations(filePath, content) {
  const violations = new Map();

  if (filePath.endsWith('.html')) {
    for (const match of content.matchAll(/(?:href|src|action)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
      const target = match[1] ?? match[2] ?? '';
      if (isInternalTarget(target) && containsUtmParam(target)) {
        violations.set(target, `${filePath}: internal link contains utm_ parameter -> ${target}`);
      }
    }

    for (const match of content.matchAll(/https?:\/\/[^\s"'<>`\\]+/gi)) {
      const url = match[0];
      if (isInternalTarget(url) && containsUtmParam(url) && !violations.has(url)) {
        violations.set(url, `${filePath}: internal URL contains utm_ parameter -> ${url}`);
      }
    }

    return [...violations.values()];
  }

  // JS files: scan string/template literals and raw internal URL patterns
  const strippedComments = content
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/[^\n]*/g, '$1');

  for (const match of strippedComments.matchAll(/'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"|`((?:\\.|[^`\\])*)`/g)) {
    const literal = match[1] ?? match[2] ?? match[3] ?? '';
    if (!containsUtmParam(literal)) continue;

    if (/^https?:\/\//i.test(literal)) {
      if (isInternalTarget(literal)) {
        violations.set(literal, `${filePath}: internal URL literal contains utm_ parameter -> ${literal}`);
      }
    } else if (/^(\/|\.\.?\/|\?|#)/.test(literal) || /[?&]utm_/i.test(literal)) {
      violations.set(literal, `${filePath}: internal link literal contains utm_ parameter -> ${literal}`);
    }
  }

  for (const match of strippedComments.matchAll(/https?:\/\/(?:www\.)?innova(?:pm\.pl|\.pm)[^\s"'`<>)]*/gi)) {
    if (containsUtmParam(match[0]) && !violations.has(match[0])) {
      violations.set(match[0], `${filePath}: internal URL contains utm_ parameter -> ${match[0]}`);
    }
  }

  return [...violations.values()];
}

// 1. Verify ALLOWED_PATHS stays in sync with sitemap.xml
const sitemap = readFileSync(resolve(root, 'sitemap.xml'), 'utf8');
const sitemapPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => new URL(loc).pathname);
assert.deepEqual(
  [...ALLOWED_PATHS].sort(),
  [...new Set(sitemapPaths)].sort(),
  'ALLOWED_PATHS in scripts/utm.mjs must match sitemap.xml URLs',
);

// 2. Verify allowed mediums and presets
assert.deepEqual(ALLOWED_MEDIUMS, ['organic_social', 'paid_social', 'email', 'referral', 'cpc']);
assert.equal(LINKEDIN_PRESETS.length, 8, 'Expected 8 ready-to-copy LinkedIn presets');

const presetUrls = getLinkedInPresetUrls();
const presetIds = new Set(presetUrls.map((preset) => preset.id));
for (const requiredId of [
  'profil_prywatny',
  'profil_firmowy',
  'post_doradztwo',
  'post_cross_media',
  'post_diagnostyka_fazy_zero',
  'post_wdrozenie_ai_msp',
  'post_dotacje_feng_smart',
  'post_lekkie_pmo_msp',
]) {
  assert.ok(presetIds.has(requiredId), `Missing LinkedIn preset: ${requiredId}`);
}
const phaseZeroPreset = presetUrls.find((preset) => preset.id === 'post_diagnostyka_fazy_zero');
assert.ok(
  phaseZeroPreset.url.startsWith('https://innova.pm/wiedza/diagnostyka-fazy-zero/?'),
  'post_diagnostyka_fazy_zero preset must point to /wiedza/diagnostyka-fazy-zero/',
);
for (const preset of presetUrls) {
  assert.ok(preset.url.startsWith(SITE_ORIGIN), `Preset URL must start with ${SITE_ORIGIN}: ${preset.url}`);
  const validated = validateUtmParams(preset.url);
  assert.equal(validated.source, 'linkedin');
  assert.equal(validated.medium, 'organic_social');
}

// 3. Valid buildUtmUrl & validateUtmParams cases
const homeUrl = buildUtmUrl({
  path: '/',
  source: 'linkedin',
  medium: 'organic_social',
  campaign: '2026-12_pmo_msp',
  content: 'founder_post',
});
assert.equal(
  homeUrl,
  'https://innova.pm/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_pmo_msp&utm_content=founder_post',
);
assert.equal(validateUtmParams(homeUrl).campaign, '2026-12_pmo_msp');

for (const path of ALLOWED_PATHS) {
  const built = buildUtmUrl({
    path,
    source: 'newsletter',
    medium: 'email',
    campaign: '2026-12_ai_audit',
  });
  assert.equal(built, `https://innova.pm${path}?utm_source=newsletter&utm_medium=email&utm_campaign=2026-12_ai_audit`);
  assert.equal(validateUtmParams(built).path, path);
}

for (const medium of ALLOWED_MEDIUMS) {
  const built = buildUtmUrl({
    path: '/cross-media/',
    source: 'partner',
    medium,
    campaign: '2026-12_zpr_test',
  });
  assert.equal(validateUtmParams(built).medium, medium);
}

// 4. Invalid cases must throw
const invalidBuildCases = [
  ['invalid utm_medium', { path: '/', source: 'linkedin', medium: 'social', campaign: '2026-12_test' }],
  ['empty utm_medium', { path: '/', source: 'linkedin', medium: '', campaign: '2026-12_test' }],
  ['uppercase source', { path: '/', source: 'LinkedIn', medium: 'organic_social', campaign: '2026-12_test' }],
  ['uppercase campaign', { path: '/', source: 'linkedin', medium: 'organic_social', campaign: '2026-12_PMO' }],
  ['uppercase content', { path: '/', source: 'linkedin', medium: 'organic_social', campaign: '2026-12_test', content: 'Hero_CTA' }],
  ['foreign host as path', { path: 'https://example.com/', source: 'linkedin', medium: 'organic_social', campaign: '2026-12_test' }],
  ['foreign origin option', { origin: 'https://example.com', path: '/', source: 'linkedin', medium: 'organic_social', campaign: '2026-12_test' }],
  ['disallowed path', { path: '/nieistniejaca/', source: 'linkedin', medium: 'organic_social', campaign: '2026-12_test' }],
  ['missing trailing slash', { path: '/cross-media', source: 'linkedin', medium: 'organic_social', campaign: '2026-12_test' }],
  ['space in content', { path: '/', source: 'linkedin', medium: 'organic_social', campaign: '2026-12_test', content: 'founder post' }],
  ['polish diacritic (non-ASCII)', { path: '/', source: 'linkedin', medium: 'organic_social', campaign: '2026-12_wdrożenia' }],
  ['email PII in source', { path: '/', source: 'jan@firma.pl', medium: 'email', campaign: '2026-12_test' }],
  ['phone PII in content', { path: '/', source: 'linkedin', medium: 'organic_social', campaign: '2026-12_test', content: '608-103-902' }],
  ['numeric phone PII in campaign', { path: '/', source: 'linkedin', medium: 'organic_social', campaign: '608103902' }],
  ['missing campaign', { path: '/', source: 'linkedin', medium: 'organic_social' }],
  ['empty content when explicitly provided', { path: '/', source: 'linkedin', medium: 'organic_social', campaign: '2026-12_test', content: '' }],
];

for (const [label, params] of invalidBuildCases) {
  assert.throws(
    () => buildUtmUrl(params),
    Error,
    `buildUtmUrl must reject ${label}`,
  );
  assert.throws(
    () => validateUtmParams(params),
    Error,
    `validateUtmParams(object) must reject ${label}`,
  );
}

const invalidUrlCases = [
  ['foreign host', 'https://evil.example/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_test'],
  ['www host', 'https://www.innova.pm/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_test'],
  ['http instead of https', 'http://innova.pm/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_test'],
  ['invalid utm_medium', 'https://innova.pm/?utm_source=linkedin&utm_medium=banner&utm_campaign=2026-12_test'],
  ['uppercase value', 'https://innova.pm/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_Test'],
  ['uppercase key', 'https://innova.pm/?UTM_SOURCE=linkedin&utm_medium=organic_social&utm_campaign=2026-12_test'],
  ['encoded space %20', 'https://innova.pm/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_test&utm_content=hero%20cta'],
  ['plus sign in value', 'https://innova.pm/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_test&utm_content=hero+cta'],
  ['extra non-UTM param (PII risk)', 'https://innova.pm/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_test&email=a@b.pl'],
  ['hash fragment', 'https://innova.pm/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_test#kontakt'],
  ['disallowed path', 'https://innova.pm/404.html?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_test'],
];

for (const [label, url] of invalidUrlCases) {
  assert.throws(
    () => validateUtmParams(url),
    Error,
    `validateUtmParams(url) must reject ${label}`,
  );
}

// 5. CLI smoke tests
const presetsCliOutput = execFileSync(process.execPath, [utmScriptPath], { encoding: 'utf8' });
for (const preset of presetUrls) {
  assert.ok(presetsCliOutput.includes(preset.url), `CLI default output missing preset URL: ${preset.url}`);
}

const builtCliOutput = execFileSync(
  process.execPath,
  [
    utmScriptPath,
    '--path', '/cross-media/',
    '--source', 'linkedin',
    '--medium', 'organic_social',
    '--campaign', '2026-12_zpr_kampania',
    '--content', 'post_cta',
  ],
  { encoding: 'utf8' },
).trim();
assert.equal(
  builtCliOutput,
  'https://innova.pm/cross-media/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_zpr_kampania&utm_content=post_cta',
);

const noContentCliOutput = execFileSync(
  process.execPath,
  [
    utmScriptPath,
    '--path=/',
    '--source=linkedin',
    '--medium=organic_social',
    '--campaign=2026-12_pmo_msp',
  ],
  { encoding: 'utf8' },
).trim();
assert.equal(
  noContentCliOutput,
  'https://innova.pm/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_pmo_msp',
);

const validateCliOutput = execFileSync(
  process.execPath,
  [utmScriptPath, '--validate', noContentCliOutput],
  { encoding: 'utf8' },
).trim();
assert.equal(validateCliOutput, noContentCliOutput);

assert.throws(
  () =>
    execFileSync(
      process.execPath,
      [
        utmScriptPath,
        '--path', '/',
        '--source', 'linkedin',
        '--medium', 'invalid_medium',
        '--campaign', '2026-12_test',
      ],
      { encoding: 'utf8', stdio: 'pipe' },
    ),
  'CLI must exit non-zero for invalid utm_medium',
);

// 6. Self-test internal link scanner & scan all site HTML and JS files
assert.equal(findInternalUtmViolations('test.html', '<a href="/cross-media/?utm_source=nav">link</a>').length, 1);
assert.equal(findInternalUtmViolations('test.html', '<a href="https://innova.pm/?utm_medium=referral">link</a>').length, 1);
assert.equal(findInternalUtmViolations('test.html', '<a href="https://external.example.com/?utm_source=x">out</a>').length, 0);
assert.equal(findInternalUtmViolations('test.js', "const u = '/?utm_campaign=internal';").length, 1);
assert.equal(findInternalUtmViolations('test.js', 'const u = `https://innova.pm/cross-media/?utm_source=${s}`;').length, 1);

const allViolations = [];
for (const file of [...HTML_FILES, ...JS_FILES]) {
  const fullPath = resolve(root, file);
  assert.ok(existsSync(fullPath), `Missing file required for UTM internal-link scan: ${file}`);
  const content = readFileSync(fullPath, 'utf8');
  allViolations.push(...findInternalUtmViolations(file, content));
}

assert.deepEqual(
  allViolations,
  [],
  `Internal links must never contain utm_ parameters:\n${allViolations.join('\n')}`,
);

// 7. Verify IndexNow dry-run payload against key file and sitemap.xml
const indexNowScriptPath = resolve(root, 'scripts/indexnow-ping.mjs');
const indexNowDryOutput = execFileSync(
  process.execPath,
  [indexNowScriptPath, '--dry-run'],
  { encoding: 'utf8' },
);
const indexNowDryJson = JSON.parse(indexNowDryOutput);
assert.equal(indexNowDryJson.endpoint, 'https://api.indexnow.org/indexnow');
assert.equal(indexNowDryJson.host, 'innova.pm');
assert.match(indexNowDryJson.key, /^[0-9a-f]{32}$/);
assert.equal(indexNowDryJson.keyLocation, `https://innova.pm/${indexNowDryJson.key}.txt`);
assert.ok(existsSync(resolve(root, `${indexNowDryJson.key}.txt`)), 'IndexNow key file must exist in root');
assert.deepEqual(
  [...indexNowDryJson.urlList].sort(),
  [...new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => loc.trim()))].sort(),
  'IndexNow dry-run urlList must match sitemap.xml URLs',
);

console.log(
  `UTM check passed (${presetUrls.length} LinkedIn presets, builder/validator unit tests, CLI checks, IndexNow dry-run, and ${HTML_FILES.length + JS_FILES.length} site files scanned with 0 internal utm_ links).`,
);
