import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';

const root = resolve(import.meta.dirname, '..');
const html = readFileSync(resolve(root, 'cross-media/index.html'), 'utf8');
const enHtml = readFileSync(resolve(root, 'cross-media/en/index.html'), 'utf8');
const source = readFileSync(resolve(root, 'cross-media/cross-media.js'), 'utf8');
const translationsSource = readFileSync(resolve(root, 'cross-media/translations.js'), 'utf8');
const stylesheet = readFileSync(resolve(root, 'cross-media/cross-media.css'), 'utf8');
for (const [, selector] of stylesheet.matchAll(/(?:^|[{}])([^{}]*\bnav\b[^{}]*)\{/g)) {
  assert.ok(selector.trim().startsWith('.site-header nav'), `Header navigation CSS must not affect footer: ${selector}`);
}
for (const [page, locale, baseDir] of [
  [html, 'pl', resolve(root, 'cross-media')],
  [enHtml, 'en', resolve(root, 'cross-media/en')],
]) {
  const ids = [...page.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, `${locale} IDs must be unique`);
  assert.equal((page.match(/<h1\b/g) || []).length, 1, `${locale} must have exactly one h1`);
  for (const [, value] of page.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (value.startsWith('#')) assert.ok(ids.includes(value.slice(1)), `${locale} missing anchor ${value}`);
    else if (!/^(https?:|mailto:|tel:)/.test(value)) {
      assert.ok(existsSync(resolve(baseDir, value.split(/[?#]/)[0])), `${locale} missing asset ${value}`);
    }
  }
  assert.equal((page.match(/class="channel-card"/g) || []).length, 6, `${locale} must keep 6 channel cards`);
  assert.equal(new Set([...page.matchAll(/(?:\.\.?\/)logos\/([^" ]+)/g)].map(m => m[1])).size, 7, `${locale} must include all 7 logos`);
  assert.ok(page.includes('https://www.grupazpr.pl/#kontakt'), `${locale} must preserve Grupa ZPR Media official contact`);
  assert.equal((page.match(/class="brand-owner-note"/g) || []).length, 1, `${locale} must preserve brand-owner-note`);
  assert.ok(page.includes('<table class="comparison-table">'), `${locale} must render comparison table`);
  assert.equal((page.match(/<tbody>[\s\S]*?<\/tbody>/)[0].match(/<tr>/g) || []).length, 5, `${locale} comparison table must have 5 rows`);
}
assert.ok(html.includes('https://innova.pm/cross-media/'));
assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
assert.ok(html.includes('name="robots" content="index,follow,max-image-preview:large"'));
const polishUrl = 'https://innova.pm/cross-media/';
const englishUrl = `${polishUrl}en/`;
const expectedFaqCount = 10;
const faqByLocale = {};
for (const [page, locale, url] of [
  [html, 'pl', polishUrl],
  [enHtml, 'en', englishUrl],
]) {
  assert.deepEqual(Object.fromEntries([...page.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)]
    .map(([, language, href]) => [language, href])), { pl: polishUrl, en: englishUrl, 'x-default': polishUrl });
  const graph = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const webPage = graph.find(node => node['@type'] === 'WebPage');
  const service = graph.find(node => node['@type'] === 'Service');
  assert.equal(webPage.url, url);
  assert.equal(webPage.inLanguage, locale);
  assert.equal(webPage.isPartOf['@id'], 'https://innova.pm/#website');
  assert.equal(webPage.mainEntity['@id'], service['@id']);
  assert.equal(service['@id'], `${polishUrl}#service`);
  assert.equal(service.provider['@id'], 'https://innova.pm/#organization');

  const faq = graph.find(node => node['@type'] === 'FAQPage').mainEntity;
  const visibleFaq = [...page.matchAll(/<details><summary>([^<]+)<\/summary><p>([^<]+)<\/p><\/details>/g)];
  assert.equal(faq.length, expectedFaqCount, `${locale} JSON-LD FAQPage must include ${expectedFaqCount} items`);
  assert.equal(visibleFaq.length, faq.length, `${locale} visible FAQ count must match JSON-LD FAQPage count (${faq.length})`);
  assert.deepEqual(visibleFaq.map(([, question, answer]) => [question, answer]),
    faq.map(item => [item.name, item.acceptedAnswer.text]), `${locale} FAQ metadata must match visible copy`);
  faqByLocale[locale] = faq;
}
assert.equal(faqByLocale.pl.length, faqByLocale.en.length, 'PL and EN FAQ counts must match');
const translationsSandbox = { window: {} };
vm.runInNewContext(translationsSource, translationsSandbox);
const enDictionary = translationsSandbox.window.crossMediaEnglish;
assert.ok(enDictionary && typeof enDictionary === 'object', 'translations.js must define window.crossMediaEnglish');
for (let i = 0; i < faqByLocale.pl.length; i++) {
  assert.equal(enDictionary[faqByLocale.pl[i].name], faqByLocale.en[i].name, `translations.js missing/mismatched FAQ question #${i + 1}`);
  assert.equal(enDictionary[faqByLocale.pl[i].acceptedAnswer.text], faqByLocale.en[i].acceptedAnswer.text, `translations.js missing/mismatched FAQ answer #${i + 1}`);
}
assert.ok(enHtml.includes('<title>Advertise in Poland:'), 'EN title must target international advertisers in Poland');
assert.ok(enHtml.includes('independent advisor'), 'EN hero must clarify independent advisor positioning');
const plComparisonCells = [...html.match(/<table class="comparison-table">[\s\S]*?<\/table>/)[0].matchAll(/<t[hd][^>]*>([^<]+)<\/t[hd]>/g)].map(m => m[1]);
const enComparisonCells = [...enHtml.match(/<table class="comparison-table">[\s\S]*?<\/table>/)[0].matchAll(/<t[hd][^>]*>([^<]+)<\/t[hd]>/g)].map(m => m[1].replace(/&amp;/g, '&'));
assert.equal(plComparisonCells.length, 18, 'Comparison table must have 3 header cells + 5*3 body cells');
assert.deepEqual(plComparisonCells.map(text => enDictionary[text]), enComparisonCells, 'Comparison table PL->EN translations must stay synchronized');
assert.equal((html.match(/src="\.\.\/assets\/analytics\.js(?:\?v=\d+)?"/g) || []).length, 1);
assert.ok(readFileSync(resolve(root, 'sitemap.xml'), 'utf8').includes('https://innova.pm/cross-media/'));
assert.ok(!html.includes('Jeden cel. Dobrany zestaw kanałów.'));
assert.ok(!html.includes('Marki i znaki należą do ich właścicieli.'));
assert.ok(html.includes('Prawa do marek i znaków przysługują właściwym spółkom z Grupy ZPR Media.'));
assert.ok(html.includes('https://www.grupazpr.pl/#kontakt'));
assert.equal((html.match(/class="brand-owner-note"/g) || []).length, 1);

function setup(response, storedConsent = null, storageThrows = false) {
  const nodes = {};
  function node(id) {
    return nodes[id] ||= { dataset: {}, handlers: {}, hidden: true, value: '', disabled: false,
      innerHTML: 'Wyślij', textContent: '', attrs: {},
      addEventListener(name, fn) { this.handlers[name] = fn; },
      setAttribute(key, value) { this.attrs[key] = value; }, getAttribute(key) { return this.attrs[key]; },
      removeAttribute(key) { delete this.attrs[key]; }, focus() {},
      setCustomValidity(value) { this.validationMessage = value; }, reportValidity() { return !this.validationMessage; },
      classList: { remove() {}, toggle() {} }, contains() { return false; }
    };
  }
  const button = node('submit');
  const form = node('brief');
  form.action = 'https://formspree.io/f/mnngrewp';
  form.reportValidity = () => true;
  form.querySelector = () => button;
  form.reset = () => { form.wasReset = true; };
  const calls = [], events = [], consent = [];
  const storage = { getItem() { if (storageThrows) throw Error('blocked'); return storedConsent; }, setItem(key, value) { if (storageThrows) throw Error('blocked'); storedConsent = value; } };
  const window = { innovaTrack: (...args) => events.push(args), innovaSetAnalyticsConsent: value => consent.push(value), setTimeout: () => 1, clearTimeout() {} };
  const document = { getElementById: node, querySelector: () => node('menu'), addEventListener: (name, fn) => { node('document').handlers[name] = fn; } };
  class SyntheticFormData { constructor() { this.data = { service_line: 'zpr_cross_media' }; } }
  const fetch = async (url, options) => { calls.push({ url, options }); if (response instanceof Error) throw response; return response; };
  vm.runInNewContext(source, { document, window, localStorage: storage, fetch, FormData: SyntheticFormData, AbortController, Object, String, Error });
  return { node, form, button, calls, events, consent };
}
const success = setup({ ok: true });
await success.form.handlers.submit({ preventDefault() {} });
assert.equal(success.calls.length, 1);
assert.equal(success.calls[0].options.method, 'POST');
assert.equal(success.node('form-status').dataset.state, 'success');
assert.ok(success.form.wasReset);
assert.equal(success.events.filter(e => e[0] === 'generate_lead').length, 1);
assert.equal(success.button.disabled, false);
for (const response of [{ ok: false, status: 422 }, new Error('Network unavailable'), Object.assign(new Error('Timed out'), { name: 'AbortError' })]) {
  const fail = setup(response);
  await fail.form.handlers.submit({ preventDefault() {} });
  assert.equal(fail.node('form-status').dataset.state, 'error');
  assert.ok(!fail.form.wasReset, 'Failed submission must preserve values');
  assert.ok(!fail.events.some(e => e[0] === 'generate_lead'));
  assert.equal(fail.button.disabled, false);
}
const invalid = setup({ ok: true });
for (const file of [{name:'brief.exe',size:20},{name:'brief.pdf',size:11*1024*1024}]) {
  const upload = setup({ok:true});
  upload.node('brief-attachment').files = [file];
  await upload.form.handlers.submit({preventDefault(){}});
  assert.equal(upload.calls.length,0);
  assert.ok(upload.node('brief-attachment').validationMessage);
}
const upload = setup({ok:true});
upload.node('brief-attachment').files = [{name:'brief.pdf',size:2048}];
await upload.form.handlers.submit({preventDefault(){}});
assert.equal(upload.calls.length,1);
invalid.form.reportValidity = () => false;
await invalid.form.handlers.submit({ preventDefault() {} });
assert.equal(invalid.calls.length, 0);
const repeated = setup({ ok: true });
repeated.button.disabled = true;
await repeated.form.handlers.submit({ preventDefault() {} });
assert.equal(repeated.calls.length, 0);
const blocked = setup({ ok: true }, null, true);
assert.equal(blocked.node('cookie-banner').hidden, false);
blocked.node('cookie-reject').handlers.click();
assert.equal(blocked.consent[0], 'denied');
assert.equal(blocked.node('cookie-banner').hidden, true);
const accepted = setup({ ok: true }, null, false);
assert.equal(accepted.node('cookie-banner').hidden, false);
accepted.node('cookie-accept').handlers.click();
assert.deepEqual(accepted.consent, ['granted']);
assert.equal(accepted.node('cookie-banner').hidden, true);
for (const [, params] of success.events) {
  assert.equal(params.service_line, 'zpr_cross_media');
  assert.ok(!['name', 'email', 'phone', 'company', 'campaign_area'].some(key => key in params), 'No contact data in analytics');
}
console.log(`Cross-media checks passed: assets, anchors, 7 logos, 6 channels, comparison table, ${expectedFaqCount} PL/EN FAQs, translations sync, success, HTTP/network/timeout errors, validation, duplicate guard, blocked storage, analytics privacy. No requests sent.`);
