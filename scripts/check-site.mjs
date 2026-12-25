import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const errors = [];
const required = [
  'index.html',
  'robots.txt',
  'sitemap.xml',
  'assets/home.js',
  'assets/analytics.js',
  'assets/site.css',
  'assets/checklist.js',
  'assets/checklist.css',
  'assets/photos/hero-640.webp',
  'assets/photos/hero-1280.webp',
  'assets/photos/hero-1920.webp',
  'assets/photos/service-strategy-480.webp',
  'assets/photos/service-strategy-960.webp',
  'assets/photos/service-digital-480.webp',
  'assets/photos/service-digital-960.webp',
  'assets/photos/service-finance-480.webp',
  'assets/photos/service-finance-960.webp',
  'assets/photos/service-training-480.webp',
  'assets/photos/service-training-960.webp',
  'assets/photos/coop-b2b-480.webp',
  'assets/photos/coop-b2b-960.webp',
  'assets/photos/coop-interim-480.webp',
  'assets/photos/coop-interim-960.webp',
  'assets/photos/case-support-480.webp',
  'assets/photos/case-support-960.webp',
  'assets/photos/case-saas-480.webp',
  'assets/photos/case-saas-960.webp',
  'assets/photos/case-oze-480.webp',
  'assets/photos/case-oze-960.webp',
  'assets/photos/knowhow-photo-480.webp',
  'assets/photos/knowhow-photo-960.webp',
  'assets/card-images/diagnostyka-fazy-zero.webp',
  'assets/innova-og.jpg',
  'assets/og-checklista-agent-ai.jpg',
  'assets/krzysztof-fiedorowicz.webp',
];

for (const file of required) {
  if (!existsSync(resolve(root, file))) errors.push(`missing required file: ${file}`);
}

// Każde zdjęcie z assets/photos musi być użyte na stronie (bez martwych plików).
const pagesHtml = ['index.html', 'cross-media/index.html', 'cross-media/en/index.html', '404.html', 'polityka-prywatnosci/index.html', 'know-how/checklista-agent-ai/index.html']
  .filter((file) => existsSync(resolve(root, file)))
  .map((file) => readFileSync(resolve(root, file), 'utf8'))
  .join('\n');
for (const photo of readdirSync(resolve(root, 'assets/photos'))) {
  if (!pagesHtml.includes(`assets/photos/${photo}`)) errors.push(`unused photo: assets/photos/${photo}`);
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
  /<script\s+src="\.\/assets\/home\.js\?v=20261226"><\/script>/,
  /<link\s+rel="stylesheet"\s+href="\.\/assets\/site\.css\?v=\d{8}"/,
]) {
  if (!pattern.test(html)) errors.push(`missing index requirement: ${pattern}`);
}

const analytics = readFileSync(resolve(root, 'assets/analytics.js'), 'utf8');
const homeScript = readFileSync(resolve(root, 'assets/home.js'), 'utf8');
const siteCss = readFileSync(resolve(root, 'assets/site.css'), 'utf8');
for (const pattern of [
  /\.ipm-section/,
  /:focus-visible/,
  /prefers-reduced-motion:\s*reduce/,
]) {
  if (!pattern.test(siteCss)) errors.push(`missing site.css requirement: ${pattern}`);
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
for (const value of ['id="uslugi"', 'id="proces"', 'id="wdrozenia"', 'id="o-mnie"', 'id="faq"', 'id="kontakt"',
  'mailto:krzysztof@innova.pm', 'tel:+48608103902']) {
  if (!main.includes(value)) errors.push(`missing static home content: ${value}`);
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
    /src="\/assets\/analytics\.js\?v=20261222"/,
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
  'style-src': ["'self'", "'unsafe-inline'"],
  'font-src': ["'self'"],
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
  ['index.html', './assets/analytics.js?v=20261222'],
  ['404.html', '/assets/analytics.js?v=20261222'],
  ['polityka-prywatnosci/index.html', '/assets/analytics.js?v=20261222'],
  ['know-how/checklista-agent-ai/index.html', '/assets/analytics.js?v=20261222'],
  ['cross-media/index.html', '../assets/analytics.js?v=20261222'],
  ['cross-media/en/index.html', '../../assets/analytics.js?v=20261222'],
];

for (const [page, analyticsSrc] of htmlPagesWithAnalytics) {
  const content = readFileSync(resolve(root, page), 'utf8');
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
for (const page of ['index.html', '404.html', 'polityka-prywatnosci/index.html', 'know-how/checklista-agent-ai/index.html', 'cross-media/index.html', 'cross-media/en/index.html']) {
  const content = readFileSync(resolve(root, page), 'utf8');
  for (const pattern of [
    /https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-MVWSMYMWL1/,
    /window\.location\.hostname === 'innova\.pm'/,
    /__innovaTagBootstrapped/,
  ]) {
    if (!pattern.test(content)) errors.push(`${page} must carry the inline Google tag: ${pattern}`);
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
if (sitemap.includes('https://innova.pm/polityka-prywatnosci/')) {
  errors.push('sitemap must not declare the noindex privacy URL');
}
if (sitemap.includes('/wiedza/')) {
  errors.push('sitemap must not declare legacy /wiedza/ URLs');
}
{
  const privacy = readFileSync(resolve(root, 'polityka-prywatnosci/index.html'), 'utf8');
  if (!/<meta\s+name="robots"\s+content="noindex,follow"\s*\/>/.test(privacy)) {
    errors.push('polityka-prywatnosci/index.html must use robots noindex,follow');
  }
}
if (sitemap.includes('prywatno\u015bci')) {
  errors.push('sitemap must not declare the legacy Unicode privacy URL');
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

const pagesConfigPath = resolve(root, '_config.yml');
if (!existsSync(pagesConfigPath)) {
  errors.push('missing _config.yml with GitHub Pages exclude rules');
} else {
  const pagesConfig = readFileSync(pagesConfigPath, 'utf8');
  for (const entry of ['docs/', '.agents/', 'scripts/', 'skills-lock.json']) {
    if (!pagesConfig.includes(entry)) {
      errors.push(`_config.yml must exclude ${entry} from GitHub Pages`);
    }
  }
}
if (existsSync(resolve(root, '.nojekyll'))) {
  errors.push('.nojekyll would publish internal files while Pages uses the Jekyll branch deploy');
}

const wiedzaRedirects = [
  ['wiedza/diagnostyka-fazy-zero/index.html', 'https://innova.pm/know-how/checklista-agent-ai/'],
  ['wiedza/wdrozenie-ai-msp/index.html', 'https://innova.pm/know-how/checklista-agent-ai/'],
  ['wiedza/dotacje-feng-sciezka-smart/index.html', 'https://innova.pm/'],
  ['wiedza/lekkie-pmo-msp/index.html', 'https://innova.pm/'],
];
if (existsSync(resolve(root, 'wiedza/index.html'))) {
  errors.push('do not publish a /wiedza/ index page');
}
for (const [file, target] of wiedzaRedirects) {
  if (!existsSync(resolve(root, file))) {
    errors.push(`missing redirect stub: ${file}`);
    continue;
  }
  const page = readFileSync(resolve(root, file), 'utf8');
  for (const pattern of [
    /<meta name="robots" content="noindex,follow">/,
    new RegExp(`<link rel="canonical" href="${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">`),
    new RegExp(`<meta http-equiv="refresh" content="0; url=${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">`),
    new RegExp(`location\\.replace\\('${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'\\)`),
    new RegExp(`href="${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`),
  ]) {
    if (!pattern.test(page)) errors.push(`${file} redirect requirement missing: ${pattern}`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log(`Site check passed (${localRefs.length} local references verified).`);
