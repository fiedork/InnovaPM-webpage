import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const errors = [];
const knowledgePages = [
  'wiedza/diagnostyka-fazy-zero/index.html',
  'wiedza/wdrozenie-ai-msp/index.html',
  'wiedza/dotacje-feng-sciezka-smart/index.html',
  'wiedza/lekkie-pmo-msp/index.html',
];
const required = [
  'index.html',
  'robots.txt',
  'sitemap.xml',
  'llms.txt',
  'scripts/indexnow-ping.mjs',
  'assets/home.js',
  'assets/index-445a0a2a.css',
  'assets/analytics.js',
  'assets/conversion-ui.css',
  'assets/card-system.css',
  'assets/knowledge.css',
  'assets/knowledge.js',
  ...knowledgePages,
  'assets/card-images/audience-strategy.webp',
  'assets/card-images/audience-ai.webp',
  'assets/card-images/audience-product.webp',
  'assets/card-images/audience-data.webp',
  'assets/card-images/service-strategy.webp',
  'assets/card-images/service-digital.webp',
  'assets/card-images/service-finance.webp',
  'assets/card-images/service-training.webp',
  'assets/card-images/cooperation-contract.webp',
  'assets/card-images/cooperation-interim.jpg',
  'assets/card-images/knowledge-guide.webp',
  'assets/card-images/diagnostyka-fazy-zero.webp',
  'assets/card-images/process-cycles.webp',
  'assets/innova-og.jpg',
  'assets/innova-hero.webp',
  'assets/krzysztof-fiedorowicz.webp',
];

for (const file of required) {
  if (!existsSync(resolve(root, file))) errors.push(`missing required file: ${file}`);
}

const html = readFileSync(resolve(root, 'index.html'), 'utf8');
for (const pattern of [
  /<html\s+lang="pl">/,
  /<title>[^<]+<\/title>/,
  /<meta\s+name="description"/,
  /<link\s+rel="canonical"/,
  /<meta\s+property="og:image"/,
  /<meta\s+name="twitter:card"/,
  /<script\s+type="application\/ld\+json">/,
  /<script\s+src="\.\/assets\/analytics\.js(?:\?v=\d+)?"><\/script>/,
  /<script\s+src="\.\/assets\/home\.js"><\/script>/,
  /<link\s+rel="stylesheet"\s+href="\.\/assets\/conversion-ui\.css(?:\?v=\d+)?"/,
  /<link\s+rel="stylesheet"\s+href="\.\/assets\/card-system\.css\?v=\d+"/,
]) {
  if (!pattern.test(html)) errors.push(`missing index requirement: ${pattern}`);
}

const analytics = readFileSync(resolve(root, 'assets/analytics.js'), 'utf8');
const homeScript = readFileSync(resolve(root, 'assets/home.js'), 'utf8');
const cardSystem = readFileSync(resolve(root, 'assets/card-system.css'), 'utf8');
for (const pattern of [
  /#dla-kogo/,
  /#uslugi/,
  /#proces/,
  /#wspolpraca/,
  /#wdrozenia/,
  /#wiedza/,
  /:focus-visible/,
  /prefers-reduced-motion:\s*reduce/,
]) {
  if (!pattern.test(cardSystem)) errors.push(`missing card system requirement: ${pattern}`);
}

for (const asset of required.filter((file) => file.startsWith('assets/card-images/'))) {
  if (!cardSystem.includes(`./${asset.replace('assets/', '')}`)) {
    errors.push(`card image is not referenced by the card system: ${asset}`);
  }
}

for (const pattern of [
  /window\.location\.hostname === 'innova\.pm'/,
  /generate_lead/,
  /cta_click/,
  /'mailto_click'/,
  /'phone_click'/,
  /'linkedin_click'/,
  /ad_user_data: 'denied'/,
  /ad_personalization: 'denied'/,
]) {
  if (!pattern.test(analytics) && !pattern.test(homeScript)) {
    errors.push(`missing analytics requirement: ${pattern}`);
  }
}

if (/index-cfc00eb1\.js/.test(html)) {
  errors.push('index.html must not mount the previous client-rendered page');
}

for (const pattern of [
  /<meta\s+name="robots"\s+content="index,follow,max-image-preview:large"\s*\/>/,
  /<meta\s+property="og:site_name"\s+content="InnovaPM"\s*\/>/,
  /href="\/cross-media\/"/,
]) {
  if (!pattern.test(html)) errors.push(`missing index SEO requirement: ${pattern}`);
}
if ((html.match(/<h1\b/g) || []).length !== 1) {
  errors.push('index.html must expose exactly one static h1 for crawlers');
}
const main = html.replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, '')
  .match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] || '';
for (const value of ['id="uslugi"', 'id="proces"', 'id="wdrozenia"', 'id="o-mnie"', 'id="faq"', 'id="wiedza"', 'id="kontakt"',
  'mailto:krzysztof@innova.pm', 'tel:+48608103902',
  '/wiedza/diagnostyka-fazy-zero/', '/wiedza/wdrozenie-ai-msp/',
  '/wiedza/dotacje-feng-sciezka-smart/', '/wiedza/lekkie-pmo-msp/',
  'https://www.linkedin.com/company/innovapmconsulting']) {
  if (!main.includes(value)) errors.push(`missing static home content: ${value}`);
}
for (const [, i18nKey] of html.matchAll(/data-i18n(?:-[a-z]+)?="([^"]+)"/g)) {
  if (!homeScript.includes(`'${i18nKey}'`)) {
    errors.push(`index.html data-i18n key missing English translation in assets/home.js: ${i18nKey}`);
  }
}
const graphs = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
const homeGraph = graphs.length === 1 ? JSON.parse(graphs[0][1])['@graph'] : [];
for (const [type, fragment] of [['Organization', 'organization'], ['Person', 'krzysztof-fiedorowicz'], ['WebSite', 'website'], ['WebPage', 'webpage']]) {
  const nodes = homeGraph.filter(node => node['@type'] === type);
  if (nodes.length !== 1 || nodes[0]['@id'] !== `https://innova.pm/#${fragment}`) {
    errors.push(`index.html must have one ${type} node with a stable ID`);
  }
}
if (html.includes('innova_cookie_consent_v2')) {
  errors.push('index.html must not duplicate the consent-banner logic owned by analytics.js');
}

const notFound = resolve(root, '404.html');
if (!existsSync(notFound)) {
  errors.push('missing branded 404.html');
} else {
  const page = readFileSync(notFound, 'utf8');
  for (const pattern of [
    /name="robots" content="noindex,follow"/,
    /src="\/assets\/analytics\.js\?v=20261211"/,
    /href="\/cross-media\/"/,
  ]) {
    if (!pattern.test(page)) errors.push(`404 requirement missing: ${pattern}`);
  }
}

function parseCspDirectives(policy) {
  const directives = new Map();
  for (const rawDirective of policy.split(';')) {
    const trimmed = rawDirective.trim();
    if (!trimmed) continue;
    const [name, ...sources] = trimmed.split(/\s+/);
    directives.set(name, new Set(sources));
  }
  return directives;
}

function verifyCsp(label, policy, expectedDirectives) {
  if (!policy) {
    errors.push(`${label} is missing Content-Security-Policy`);
    return;
  }
  const directives = parseCspDirectives(policy);
  for (const [directiveName, requiredTokens] of Object.entries(expectedDirectives)) {
    const actualTokens = directives.get(directiveName);
    if (!actualTokens) {
      errors.push(`${label} CSP is missing directive: ${directiveName}`);
      continue;
    }
    for (const token of requiredTokens) {
      if (!actualTokens.has(token)) {
        errors.push(`${label} CSP ${directiveName} is missing token: ${token}`);
      }
    }
  }
}

const requiredCspDirectives = {
  'default-src': ["'self'"],
  'script-src': ["'self'", "'unsafe-inline'", 'https://www.googletagmanager.com', 'https://static.cloudflareinsights.com'],
  'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  'font-src': ['https://fonts.gstatic.com'],
  'img-src': ["'self'", 'data:', 'https:'],
  'connect-src': [
    "'self'",
    'https://formspree.io',
    'https://*.google-analytics.com',
    'https://*.analytics.google.com',
    'https://*.googletagmanager.com',
    'https://cloudflareinsights.com',
  ],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
};

const htmlPagesWithAnalytics = [
  ['index.html', './assets/analytics.js?v=20261211'],
  ['404.html', '/assets/analytics.js?v=20261211'],
  ['polityka-prywatnosci/index.html', '/assets/analytics.js?v=20261211'],
  ['cross-media/index.html', '../assets/analytics.js?v=20261211'],
  ['cross-media/en/index.html', '../../assets/analytics.js?v=20261211'],
  ...knowledgePages.map((page) => [page, '../../assets/analytics.js?v=20261211']),
];

for (const [page, analyticsSrc] of htmlPagesWithAnalytics) {
  const fullPath = resolve(root, page);
  if (!existsSync(fullPath)) continue;
  const content = readFileSync(fullPath, 'utf8');
  if (!content.includes(`<script src="${analyticsSrc}"></script>`)) {
    errors.push(`${page} must reference ${analyticsSrc}`);
  }
  const cspMatch = content.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
  verifyCsp(page, cspMatch?.[1] || '', requiredCspDirectives);
}

const headersFile = resolve(root, '_headers');
if (!existsSync(headersFile)) {
  errors.push('missing _headers file');
} else {
  const headersContent = readFileSync(headersFile, 'utf8');
  const headersCsp = headersContent.match(/^\s*Content-Security-Policy:\s*(.+)$/m)?.[1]?.trim() || '';
  verifyCsp('_headers', headersCsp, {
    ...requiredCspDirectives,
    'frame-ancestors': ["'none'"],
  });
}

for (const pattern of [
  /send_page_view: false/,
  /gtag\('set'/,
  /innovaTrack\('page_view'\)/,
]) {
  if (!pattern.test(analytics)) errors.push(`analytics page-context requirement missing: ${pattern}`);
}

// The Google tag is inline on every page that loads analytics.js, so crawlers and
// Search Console verification can see it in the HTML source.
for (const page of ['index.html', '404.html', 'polityka-prywatnosci/index.html', 'cross-media/index.html', 'cross-media/en/index.html', ...knowledgePages]) {
  const fullPath = resolve(root, page);
  if (!existsSync(fullPath)) continue;
  const content = readFileSync(fullPath, 'utf8');
  for (const pattern of [
    /https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-MVWSMYMWL1/,
    /window\.location\.hostname === 'innova\.pm'/,
    /__innovaTagBootstrapped/,
  ]) {
    if (!pattern.test(content)) errors.push(`${page} must carry the inline Google tag: ${pattern}`);
  }
}

for (const page of knowledgePages) {
  const fullPath = resolve(root, page);
  if (!existsSync(fullPath)) continue;
  const content = readFileSync(fullPath, 'utf8');
  if ((content.match(/<h1\b/g) || []).length !== 1) {
    errors.push(`${page} must expose exactly one h1`);
  }
  if (!/<link\b[^>]*href="\.\.\/\.\.\/assets\/knowledge\.css(?:\?v=\d+)?"/.test(content)) {
    errors.push(`${page} must link internally to ../../assets/knowledge.css`);
  }
  if (!/<script\b[^>]*src="\.\.\/\.\.\/assets\/knowledge\.js(?:\?v=\d+)?"/.test(content)) {
    errors.push(`${page} must link internally to ../../assets/knowledge.js`);
  }
  for (const id of ['cookie-banner', 'cookie-accept', 'cookie-reject', 'cookie-settings']) {
    if (!content.includes(`id="${id}"`)) {
      errors.push(`${page} must include cookie control id="${id}"`);
    }
  }
}

for (const section of ['uslugi', 'wdrozenia', 'faq']) {
  if (!html.includes(`data-conversion-cta="${section}"`)) {
    errors.push(`missing repeated CTA after section: ${section}`);
  }
}

for (const copy of [
  'Umów bezpłatną konsultację 30 min',
  'Book a free 30-min consultation',
  'Zobacz przykłady wdrożeń',
  'See implementation examples',
  'Poproś o termin konsultacji',
  'Request a consultation slot',
]) {
  if (!html.includes(copy) && !homeScript.includes(copy)) {
    errors.push(`missing conversion copy: ${copy}`);
  }
}

const localRefs = [...html.matchAll(/(?:src|href)="(?:\.\/)?(assets\/[^"#?]+)/g)].map((m) => m[1]);
for (const ref of localRefs) {
  if (!existsSync(resolve(root, ref))) errors.push(`broken local reference: ${ref}`);
}

const sitemap = readFileSync(resolve(root, 'sitemap.xml'), 'utf8');
const siteOrigin = 'https://innova.pm';
for (const [, url] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const { origin, pathname } = new URL(url);
  const file = pathname === '/' ? 'index.html' : `${pathname.slice(1)}index.html`;
  if (origin !== siteOrigin || !pathname.endsWith('/') || !existsSync(resolve(root, file))) {
    errors.push(`sitemap URL does not map to a site document: ${url}`);
    continue;
  }

  const page = readFileSync(resolve(root, file), 'utf8');
  const canonicals = [...page.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"/g)];
  if (canonicals.length !== 1 || canonicals[0][1] !== url) {
    errors.push(`${file} must have exactly one self-referencing canonical`);
  }
  if ((page.match(/<meta\s+name="description"/g) || []).length !== 1) {
    errors.push(`${file} must have exactly one meta description`);
  }
}
if (!sitemap.includes('https://innova.pm/polityka-prywatnosci/')) {
  errors.push('sitemap is missing the canonical privacy URL');
}
for (const slug of ['diagnostyka-fazy-zero', 'wdrozenie-ai-msp', 'dotacje-feng-sciezka-smart', 'lekkie-pmo-msp']) {
  if (!sitemap.includes(`https://innova.pm/wiedza/${slug}/`)) {
    errors.push(`sitemap is missing knowledge guide URL: /wiedza/${slug}/`);
  }
}
if (sitemap.includes('prywatno\u015bci')) {
  errors.push('sitemap must not declare the legacy Unicode privacy URL');
}

const llmsPath = resolve(root, 'llms.txt');
if (existsSync(llmsPath)) {
  const llms = readFileSync(llmsPath, 'utf8');
  for (const requiredRef of [
    'https://innova.pm/',
    'https://innova.pm/wiedza/diagnostyka-fazy-zero/',
    'https://innova.pm/wiedza/wdrozenie-ai-msp/',
    'https://innova.pm/wiedza/dotacje-feng-sciezka-smart/',
    'https://innova.pm/wiedza/lekkie-pmo-msp/',
    'https://innova.pm/cross-media/',
    'https://innova.pm/cross-media/en/',
    'krzysztof@innova.pm',
  ]) {
    if (!llms.includes(requiredRef)) errors.push(`llms.txt is missing required reference: ${requiredRef}`);
  }
}

const indexNowKeyFiles = readdirSync(root).filter((name) => /^[0-9a-f]{32}\.txt$/.test(name));
if (indexNowKeyFiles.length !== 1) {
  errors.push(`expected exactly 1 32-char hex IndexNow key file in root, found ${indexNowKeyFiles.length}`);
} else {
  const keyFile = indexNowKeyFiles[0];
  const expectedKey = keyFile.slice(0, 32);
  const actualKey = readFileSync(resolve(root, keyFile), 'utf8').trim();
  if (actualKey !== expectedKey) {
    errors.push(`IndexNow key file ${keyFile} contents do not match its filename key`);
  }
}

// Legacy Unicode URL (declared in the sitemap until 2026-09-08 and indexed by Google)
// must keep resolving and redirect clients to the canonical ASCII page.
const legacyRedirect = resolve(root, 'polityka-prywatno\u015bci', 'index.html');
if (!existsSync(legacyRedirect)) {
  errors.push('missing legacy redirect for /polityka-prywatno\u015bci/');
} else {
  const redirect = readFileSync(legacyRedirect, 'utf8');
  for (const pattern of [
    /<link rel="canonical" href="https:\/\/innova\.pm\/polityka-prywatnosci\/">/,
    /<meta http-equiv="refresh" content="0; url=https:\/\/innova\.pm\/polityka-prywatnosci\/">/,
    /href="https:\/\/innova\.pm\/polityka-prywatnosci\/"/,
  ]) {
    if (!pattern.test(redirect)) errors.push(`legacy redirect requirement missing: ${pattern}`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log(`Site check passed (${localRefs.length} local references verified).`);
