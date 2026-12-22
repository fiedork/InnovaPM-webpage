import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../assets/analytics.js', import.meta.url), 'utf8');
const cfBeaconUrl = 'https://static.cloudflareinsights.com/beacon.min.js';

function createDomEnv({ hostname, storedConsent = null, pathname = '/', metaToken = null, presetWindow = {}, existingCfScript = false }) {
  const scripts = [];
  const listeners = {};
  let currentConsent = storedConsent;
  const elements = {};

  function getNode(id) {
    if (!elements[id]) {
      elements[id] = {
        id,
        hidden: true,
        style: {},
        handlers: {},
        focused: false,
        addEventListener(name, fn) {
          this.handlers[name] = fn;
        },
        focus() {
          this.focused = true;
        },
      };
    }
    return elements[id];
  }

  const window = {
    location: { hostname, pathname },
    localStorage: {
      getItem: () => currentConsent,
      setItem: (_key, value) => {
        currentConsent = value;
      },
    },
    ...presetWindow,
  };

  const document = {
    addEventListener: (name, listener) => {
      listeners[name] = listeners[name] || [];
      listeners[name].push(listener);
    },
    createElement: () => {
      const attrs = {};
      return {
        attributes: attrs,
        setAttribute(key, value) {
          attrs[key] = value;
        },
        getAttribute(key) {
          return Object.prototype.hasOwnProperty.call(attrs, key) ? attrs[key] : null;
        },
      };
    },
    head: {
      appendChild: (script) => scripts.push(script),
    },
    getElementById: (id) => getNode(id),
    querySelector: (selector) => {
      if (selector === 'meta[name="cf-beacon-token"]' && metaToken !== null) {
        return {
          getAttribute: (name) => (name === 'content' ? metaToken : null),
        };
      }
      if (selector === `script[src="${cfBeaconUrl}"]`) {
        if (existingCfScript) return { src: cfBeaconUrl };
        return scripts.find((script) => script.src === cfBeaconUrl) || null;
      }
      return null;
    },
  };

  return {
    document,
    elements,
    getConsent: () => currentConsent,
    listeners,
    scripts,
    trigger(eventName, eventArg) {
      for (const fn of listeners[eventName] || []) fn(eventArg);
    },
    window,
  };
}

function runAnalytics(hostname, storedConsent = null, pathname = '/', options = {}) {
  const { scriptSource = source, ...envOptions } = options;
  const env = createDomEnv({ hostname, storedConsent, pathname, ...envOptions });
  vm.runInNewContext(scriptSource, { URL, document: env.document, window: env.window });
  return env;
}

const preview = runAnalytics('127.0.0.1');
assert.equal(preview.scripts.length, 0, 'preview must not load the GA4 library');
preview.window.innovaTrack('generate_lead');
preview.window.innovaSetAnalyticsConsent('granted');
preview.trigger('DOMContentLoaded');
assert.equal(preview.window.dataLayer.length, 0, 'preview must not queue analytics events');

const production = runAnalytics('innova.pm', 'granted');
assert.equal(
  production.scripts.filter((script) => script.src === 'https://www.googletagmanager.com/gtag/js?id=G-MVWSMYMWL1').length,
  1,
  'production must load the GA4 library once',
);
assert.equal(
  production.scripts.filter((script) => script.src === cfBeaconUrl).length,
  1,
  'production with configured token must load the Cloudflare beacon once',
);
assert.ok(production.listeners.click?.length, 'production must register contact link tracking');

const mockCtaLink = {
  getAttribute: (name) => {
    if (name === 'href') return '#kontakt';
    if (name === 'data-cta-location') return 'wdrozenia';
    return null;
  },
  closest: (sel) => (sel === 'a[href]' ? mockCtaLink : null),
};
production.trigger('click', { target: mockCtaLink });
const ctaEvent = production.window.dataLayer.at(-1);
assert.equal(ctaEvent[1], 'cta_click', 'CTA click must dispatch cta_click event');
assert.equal(ctaEvent[2].cta_location, 'wdrozenia', 'CTA click must retain explicit data-cta-location');
assert.equal(ctaEvent[2].cta_target, 'contact', 'CTA click must set cta_target');

const mockCrossMediaLink = {
  getAttribute: (name) => {
    if (name === 'href') return './cross-media/';
    if (name === 'data-cta') return 'nav_cross_media';
    return null;
  },
  closest: (sel) => (sel === 'a[href]' ? mockCrossMediaLink : null),
};
production.trigger('click', { target: mockCrossMediaLink });
const crossMediaEvent = production.window.dataLayer.at(-1);
assert.equal(crossMediaEvent[1], 'cta_click', 'Cross-media transition must dispatch cta_click');
assert.equal(crossMediaEvent[2].cta_target, 'cross_media', 'Cross-media transition must set cta_target to cross_media');
// Links into the checklist: exactly one cta_click per click, location from data-cta-location or the section id.
for (const [label, href, location, sectionId, expected] of [
  ['explicit location', '/know-how/checklista-agent-ai/', 'knowhow_teaser', 'know-how', 'knowhow_teaser'],
  ['section fallback', '/know-how/checklista-agent-ai/', null, 'uslugi', 'uslugi'],
  ['query and hash', '/know-how/checklista-agent-ai/?a=1#kontakt', 'wdrozenia_checklist', 'wdrozenia', 'wdrozenia_checklist'],
]) {
  const section = { id: sectionId };
  const holder = { getAttribute: () => location };
  const link = {
    getAttribute: (name) => (name === 'href' ? href : name === 'data-cta-location' ? location : null),
    closest: (sel) => {
      if (sel === 'a[href]') return link;
      if (sel === 'section') return section;
      if (sel === '[data-cta-location]') return location ? holder : null;
      return null;
    },
  };
  const before = production.window.dataLayer.length;
  production.trigger('click', { target: link });
  const added = production.window.dataLayer.slice(before);
  assert.equal(added.length, 1, `checklist link (${label}) must send exactly one event`);
  assert.equal(added[0][1], 'cta_click', `checklist link (${label}) event name`);
  assert.equal(added[0][2].cta_target, 'checklist', `checklist link (${label}) cta_target`);
  assert.equal(added[0][2].cta_location, expected, `checklist link (${label}) cta_location`);
}
assert.ok(
  production.window.dataLayer.some((entry) => entry[0] === 'consent' && entry[1] === 'default'),
  'production must set default consent',
);
assert.ok(
  production.window.dataLayer.some((entry) => entry[0] === 'consent' && entry[1] === 'update'),
  'stored analytics consent must be restored',
);
const consentUpdateIdx = production.window.dataLayer.findIndex(
  (entry) => entry[0] === 'consent' && entry[1] === 'update' && entry[2].analytics_storage === 'granted',
);
const initialPageViewIdx = production.window.dataLayer.findIndex(
  (entry) => entry[0] === 'event' && entry[1] === 'page_view',
);
assert.ok(consentUpdateIdx !== -1 && initialPageViewIdx !== -1 && consentUpdateIdx < initialPageViewIdx,
  'stored granted consent must be applied before the single startup page_view');
assert.equal(
  production.window.dataLayer.filter((entry) => entry[0] === 'event' && entry[1] === 'page_view').length,
  1,
  'page_view must not be duplicated on startup when consent is already granted',
);
production.trigger('DOMContentLoaded');
production.elements['cookie-settings'].handlers.click();
production.elements['cookie-accept'].handlers.click();
production.window.innovaSetAnalyticsConsent('granted');
assert.equal(
  production.window.dataLayer.filter((entry) => entry[0] === 'event' && entry[1] === 'page_view').length,
  1,
  're-accepting consent when startup already sent a consented page_view must not duplicate page_view',
);
assert.equal(
  production.window.dataLayer.find((entry) => entry[0] === 'config')[2].send_page_view,
  false,
  'the automatic page_view must stay disabled while the explicit one is used',
);

for (const [path, group, line] of [['/', 'Doradztwo', 'advisory'], ['/index.html', 'Doradztwo', 'advisory'], ['/cross-media/', 'Cross-media', 'zpr_cross_media'], ['/cross-media/index.html', 'Cross-media', 'zpr_cross_media'], ['/know-how/checklista-agent-ai/', 'Know-how', 'advisory'], ['/know-how/', 'Know-how', 'advisory'], ['/polityka-prywatnosci/', 'Pozostale', 'other'], ['/cross-media-other/', 'Pozostale', 'other']]) {
  const run = runAnalytics('innova.pm', null, path);
  const config = run.window.dataLayer.filter((entry) => entry[0] === 'config');
  assert.equal(config.length, 1);
  assert.equal(config[0][2].content_group, group);
  run.window.innovaTrack('generate_lead', { form_id: 'test', service_line: 'wrong' });
  const event = run.window.dataLayer.at(-1);
  assert.equal(event[2].content_group, group);
  assert.equal(event[2].service_line, line);
  assert.equal(event[2].form_id, 'test');
}

// The Google tag must live in the HTML itself: Search Console verification and other
// crawlers read the page source and never execute assets/analytics.js.
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const inlineTags = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map((match) => match[1])
  .filter((body) => body.includes('googletagmanager.com/gtag/js'));
assert.equal(inlineTags.length, 1, 'index.html must carry exactly one inline Google tag');

function runBootstrap(sources, hostname, storedConsent = null, pathname = '/', options = {}) {
  const env = createDomEnv({ hostname, storedConsent, pathname, ...options });
  const context = vm.createContext({ URL, document: env.document, window: env.window });
  for (const chunk of sources) vm.runInContext(chunk, context);
  return { ...env, context };
}

const bootstrapped = runBootstrap([...inlineTags, source], 'innova.pm', 'granted');
assert.equal(
  bootstrapped.scripts.filter((script) => script.src === 'https://www.googletagmanager.com/gtag/js?id=G-MVWSMYMWL1').length,
  1,
  'the inline tag and analytics.js must not load the GA4 library twice',
);
assert.equal(
  bootstrapped.window.__innovaTagBootstrapped,
  true,
  'the inline tag must mark itself as bootstrapped',
);
assert.ok(
  bootstrapped.window.dataLayer.some((entry) => entry[0] === 'consent' && entry[1] === 'default'),
  'the inline tag must set default consent before any hit',
);
assert.equal(
  bootstrapped.window.dataLayer.filter((entry) => entry[0] === 'event' && entry[1] === 'page_view').length,
  1,
  'the inline tag plus analytics.js must still send exactly one page_view',
);

const previewBootstrap = runBootstrap([...inlineTags, source], '127.0.0.1');
assert.equal(previewBootstrap.scripts.length, 0, 'the inline tag must stay off outside production');
assert.equal(previewBootstrap.window.dataLayer.length, 0, 'the inline tag must not queue hits outside production');

// Consent synchronization: start without consent -> initial denied page_view -> grant sends 2nd page_view -> repeat grant is idempotent.
const delayedGrant = runBootstrap([...inlineTags, source], 'innova.pm', null, '/');
assert.equal(
  delayedGrant.window.dataLayer.filter((entry) => entry[0] === 'event' && entry[1] === 'page_view').length,
  1,
  'starting without consent must send exactly one initial page_view',
);
assert.equal(
  delayedGrant.window.dataLayer.some((entry) => entry[0] === 'consent' && entry[1] === 'update'),
  false,
  'starting without stored consent must not emit consent update yet',
);
delayedGrant.trigger('DOMContentLoaded');
assert.equal(delayedGrant.elements['cookie-banner'].hidden, false, 'banner must appear when consent is unset');

delayedGrant.elements['cookie-accept'].handlers.click();
assert.equal(delayedGrant.getConsent(), 'granted');
assert.equal(delayedGrant.elements['cookie-banner'].hidden, true);
const pageViewsAfterGrant = delayedGrant.window.dataLayer
  .map((entry, idx) => ({ entry, idx }))
  .filter(({ entry }) => entry[0] === 'event' && entry[1] === 'page_view');
const grantUpdateIdx = delayedGrant.window.dataLayer.findIndex(
  (entry) => entry[0] === 'consent' && entry[1] === 'update' && entry[2].analytics_storage === 'granted',
);
assert.equal(pageViewsAfterGrant.length, 2, 'granting consent must send a second page_view after consent update');
assert.ok(
  grantUpdateIdx !== -1 && pageViewsAfterGrant[1].idx > grantUpdateIdx,
  'the second page_view must follow consent update to granted',
);
assert.equal(pageViewsAfterGrant[1].entry[2].content_group, 'Doradztwo');
assert.equal(pageViewsAfterGrant[1].entry[2].service_line, 'advisory');

// Re-opening cookie settings and clicking accept again in the same visit must not send a 3rd page_view.
delayedGrant.elements['cookie-settings'].handlers.click();
assert.equal(delayedGrant.elements['cookie-banner'].hidden, false);
delayedGrant.elements['cookie-accept'].handlers.click();
assert.equal(
  delayedGrant.window.dataLayer.filter((entry) => entry[0] === 'event' && entry[1] === 'page_view').length,
  2,
  're-accepting consent in the same session must be idempotent',
);

// Cross-media flow: start denied -> banner owned by page -> cross-media calls window.innovaSetAnalyticsConsent('granted').
const crossMediaDenied = runBootstrap([...inlineTags, source], 'innova.pm', 'denied', '/cross-media/', {
  presetWindow: { __innovaConsentOwnedByPage: true },
});
crossMediaDenied.trigger('DOMContentLoaded');
assert.equal(
  crossMediaDenied.window.dataLayer.filter((entry) => entry[0] === 'event' && entry[1] === 'page_view').length,
  1,
  'denied startup must send only the initial denied page_view',
);
crossMediaDenied.window.innovaSetAnalyticsConsent('denied');
assert.equal(
  crossMediaDenied.window.dataLayer.filter((entry) => entry[0] === 'event' && entry[1] === 'page_view').length,
  1,
  'setting denied must not send an extra page_view',
);
crossMediaDenied.window.innovaSetAnalyticsConsent('granted');
const crossMediaPageViews = crossMediaDenied.window.dataLayer.filter(
  (entry) => entry[0] === 'event' && entry[1] === 'page_view',
);
assert.equal(crossMediaPageViews.length, 2, 'cross-media grant must send the second page_view');
assert.equal(crossMediaPageViews[1][2].content_group, 'Cross-media');
assert.equal(crossMediaPageViews[1][2].service_line, 'zpr_cross_media');
crossMediaDenied.window.innovaSetAnalyticsConsent('granted');
assert.equal(
  crossMediaDenied.window.dataLayer.filter((entry) => entry[0] === 'event' && entry[1] === 'page_view').length,
  2,
  'repeated cross-media grant must not duplicate page_view',
);

// Cloudflare Web Analytics beacon checks.
const tokenPattern = /var cloudflareBeaconToken = '[^']*';/;
assert.match(source, /var cloudflareBeaconToken = '[0-9a-f]{32}';/, 'production Cloudflare beacon token must be configured');

const productionCookieless = runBootstrap([...inlineTags, source], 'innova.pm', null, '/');
const productionCfScripts = productionCookieless.scripts.filter((script) => script.src === cfBeaconUrl);
assert.equal(productionCfScripts.length, 1, 'production must load Cloudflare beacon once without cookie consent');
assert.equal(productionCfScripts[0].defer, true);
assert.equal(productionCookieless.window.__innovaCfBootstrapped, true);

const emptyTokenSource = source.replace(tokenPattern, "var cloudflareBeaconToken = '';");
const emptyTokenRun = runBootstrap([...inlineTags, emptyTokenSource], 'innova.pm', 'granted');
assert.equal(
  emptyTokenRun.scripts.some((script) => script.src === cfBeaconUrl),
  false,
  'empty cloudflareBeaconToken must not inject Cloudflare beacon script',
);
assert.equal(emptyTokenRun.window.__innovaCfBootstrapped, undefined);

const whitespaceSource = source.replace(
  tokenPattern,
  "var cloudflareBeaconToken = '   ';",
);
const whitespaceRun = runBootstrap([...inlineTags, whitespaceSource], 'innova.pm', null);
assert.equal(
  whitespaceRun.scripts.some((script) => script.src === cfBeaconUrl),
  false,
  'whitespace-only cloudflareBeaconToken must not inject Cloudflare beacon script',
);

const cfConfiguredSource = source.replace(
  tokenPattern,
  "var cloudflareBeaconToken = '  cf-test-token-123  ';",
);
const cfCookielessRun = runBootstrap([...inlineTags, cfConfiguredSource], 'innova.pm', null, '/');
const cfScripts = cfCookielessRun.scripts.filter((script) => script.src === cfBeaconUrl);
assert.equal(cfScripts.length, 1, 'Cloudflare beacon must load once on innova.pm even without cookie consent');
assert.equal(cfScripts[0].defer, true, 'Cloudflare beacon script must have defer = true');
assert.equal(
  cfScripts[0].getAttribute('data-cf-beacon'),
  JSON.stringify({ token: 'cf-test-token-123', spa: false }),
  'Cloudflare beacon must set data-cf-beacon JSON with trimmed token and spa: false',
);
assert.equal(cfCookielessRun.window.__innovaCfBootstrapped, true);

// Re-evaluating analytics.js in the same context must not duplicate the Cloudflare beacon.
vm.runInContext(cfConfiguredSource, cfCookielessRun.context);
assert.equal(
  cfCookielessRun.scripts.filter((script) => script.src === cfBeaconUrl).length,
  1,
  'Cloudflare beacon must not be injected twice',
);

const cfExistingDomRun = runBootstrap([...inlineTags, cfConfiguredSource], 'innova.pm', null, '/', {
  existingCfScript: true,
});
assert.equal(
  cfExistingDomRun.scripts.filter((script) => script.src === cfBeaconUrl).length,
  0,
  'Cloudflare beacon must not be injected when script selector already exists in DOM',
);

const cfPreviewRun = runBootstrap([...inlineTags, cfConfiguredSource], '127.0.0.1', null, '/');
assert.equal(cfPreviewRun.scripts.length, 0, 'Cloudflare beacon must never load on 127.0.0.1');
assert.equal(cfPreviewRun.window.__innovaCfBootstrapped, undefined);
assert.equal(cfPreviewRun.window.dataLayer.length, 0);

const cfMetaRun = runBootstrap([...inlineTags, emptyTokenSource], 'innova.pm', 'denied', '/', {
  metaToken: 'cf-meta-token-456',
});
const cfMetaScripts = cfMetaRun.scripts.filter((script) => script.src === cfBeaconUrl);
assert.equal(cfMetaScripts.length, 1, 'meta[name="cf-beacon-token"] fallback must load Cloudflare beacon when constant is empty');
assert.equal(
  cfMetaScripts[0].getAttribute('data-cf-beacon'),
  JSON.stringify({ token: 'cf-meta-token-456', spa: false }),
);

const cfPriorityRun = runBootstrap([...inlineTags, cfConfiguredSource], 'innova.pm', null, '/', {
  metaToken: 'cf-meta-token-456',
});
assert.equal(
  cfPriorityRun.scripts.find((script) => script.src === cfBeaconUrl).getAttribute('data-cf-beacon'),
  JSON.stringify({ token: 'cf-test-token-123', spa: false }),
  'constant cloudflareBeaconToken must take precedence over meta tag fallback',
);

console.log('Analytics check passed (inline tag, host gate, consent sync, idempotent page_view, Cloudflare beacon, single tag load, page groups and event attribution verified).');
