(function () {
  'use strict';

  var measurementId = 'G-MVWSMYMWL1';
  // Paste the Cloudflare Web Analytics beacon token here when ready.
  // Leave empty until configured so no beacon script is injected and no 400 requests fire.
  // Optional <meta name="cf-beacon-token" content="..."> fallback is used only when this constant is empty.
  var cloudflareBeaconToken = '8e175a82a0da460cbf7d78f74dd4762d';
  var consentKey = 'innova_cookie_consent_v2';
  var isProduction = window.location.hostname === 'innova.pm';
  var consentedPageViewSent = false;
  var path = window.location.pathname || '/';
  var isMedia = /^\/cross-media(?:\/|$)/.test(path);
  var isKnowHow = /^\/know-how(?:\/|$)/.test(path);
  var isHome = path === '/' || path === '/index.html' || path === '/InnovaPM-webpage/';
  var pageContext = {
    content_group: isMedia ? 'Cross-media' : isKnowHow ? 'Know-how' : isHome ? 'Doradztwo' : 'Pozostale',
    service_line: isMedia ? 'zpr_cross_media' : (isKnowHow || isHome) ? 'advisory' : 'other'
  };

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };

  function readConsent() {
    try {
      return window.localStorage.getItem(consentKey);
    } catch (error) {
      return null;
    }
  }

  function storeConsent(value) {
    try {
      window.localStorage.setItem(consentKey, value);
    } catch (error) {
      // Consent still applies to this visit when browser storage is blocked.
    }
  }

  function resolveCloudflareBeaconToken() {
    var constantToken = typeof cloudflareBeaconToken === 'string' ? cloudflareBeaconToken.trim() : '';
    if (constantToken) return constantToken;
    if (typeof document.querySelector === 'function') {
      var meta = document.querySelector('meta[name="cf-beacon-token"]');
      var metaContent = meta && typeof meta.getAttribute === 'function' ? meta.getAttribute('content') : '';
      if (typeof metaContent === 'string' && metaContent.trim()) return metaContent.trim();
    }
    return '';
  }

  function injectCloudflareBeacon() {
    var beaconToken = resolveCloudflareBeaconToken();
    var beaconSrc = 'https://static.cloudflareinsights.com/beacon.min.js';
    if (!isProduction || !beaconToken) return;
    if (window.__innovaCfBootstrapped) return;
    if (typeof document.querySelector === 'function' && document.querySelector('script[src="' + beaconSrc + '"]')) return;

    var target = document.head || document.body;
    if (!target) return;

    window.__innovaCfBootstrapped = true;
    var cfBeacon = document.createElement('script');
    cfBeacon.defer = true;
    cfBeacon.src = beaconSrc;
    cfBeacon.setAttribute('data-cf-beacon', JSON.stringify({ token: beaconToken, spa: false }));
    target.appendChild(cfBeacon);
  }

  function applyConsentUpdate(value) {
    if (!isProduction) return;
    window.gtag('consent', 'update', {
      analytics_storage: value,
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
  }

  window.innovaTrack = function (eventName, parameters) {
    if (!isProduction) return;
    window.gtag('event', eventName, Object.assign({}, parameters || {}, pageContext));
  };

  window.innovaSetAnalyticsConsent = function (value) {
    applyConsentUpdate(value);
    if (value === 'granted' && isProduction && !consentedPageViewSent) {
      consentedPageViewSent = true;
      window.innovaTrack('page_view');
    }
  };

  function setBannerVisible(visible) {
    var banner = document.getElementById('cookie-banner');
    if (!banner) return;
    banner.hidden = !visible;
    banner.style.display = visible ? 'block' : 'none';
  }

  function rememberConsent(value) {
    storeConsent(value);
    window.innovaSetAnalyticsConsent(value);
    setBannerVisible(false);
  }

  // One consent-banner handler for every page that loads this shared tag, so the
  // banner logic is not duplicated per page. Cross-media keeps its own banner
  // implementation and raises window.__innovaConsentOwnedByPage; this module then
  // stays out of the way instead of wiring the same buttons twice.
  function initConsentBanner() {
    if (typeof document.getElementById !== 'function') return;
    if (window.__innovaConsentOwnedByPage === true) return;

    var stored = readConsent();
    if (stored === 'granted' || stored === 'denied') {
      if (stored === 'denied' || !consentedPageViewSent) {
        window.innovaSetAnalyticsConsent(stored);
      }
      setBannerVisible(false);
    } else {
      setBannerVisible(true);
    }

    var accept = document.getElementById('cookie-accept');
    var reject = document.getElementById('cookie-reject');
    var settings = document.getElementById('cookie-settings');

    if (accept) accept.addEventListener('click', function () { rememberConsent('granted'); });
    if (reject) reject.addEventListener('click', function () { rememberConsent('denied'); });
    if (settings) settings.addEventListener('click', function () {
      setBannerVisible(true);
      if (reject) reject.focus();
    });
  }

  if (typeof document.addEventListener === 'function') {
    document.addEventListener('DOMContentLoaded', initConsentBanner);
  }

  if (!isProduction) return;

  // The Google tag bootstrap (default consent, js, gtag.js loader) now lives inline
  // in each page's HTML so crawlers and Search Console verification see it without
  // running this file. This fallback fires only when that inline tag is absent - for
  // example HTML cached before it shipped - so gtag.js is never loaded twice.
  if (!window.__innovaTagBootstrapped) {
    window.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      wait_for_update: 500
    });

    window.gtag('js', new Date());

    var fallbackTag = document.createElement('script');
    fallbackTag.async = true;
    fallbackTag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.appendChild(fallbackTag);
  }

  if (readConsent() === 'granted') {
    applyConsentUpdate('granted');
    consentedPageViewSent = true;
  }

  // content_group and service_line must reach every hit. Passing them as config
  // parameters alone is not enough: GA4 does not propagate them to the automatic
  // page_view or to Enhanced Measurement events. The group is therefore set for
  // the tag, the automatic page_view is disabled and an explicit page_view carries
  // the parameters, and every event sent through innovaTrack already merges them.
  window.gtag('config', measurementId, Object.assign({ send_page_view: false }, pageContext));
  window.gtag('set', pageContext);
  window.innovaTrack('page_view');

  injectCloudflareBeacon();

  document.addEventListener('click', function (event) {
    var target = event.target;
    var link = target && target.closest ? target.closest('a[href]') : null;
    if (!link) return;

    var href = link.getAttribute('href') || '';
    var explicitLocation = link.getAttribute('data-cta-location') ||
      (link.closest('[data-cta-location]') ? link.closest('[data-cta-location]').getAttribute('data-cta-location') : null) ||
      (link.closest('[data-conversion-cta]') ? link.closest('[data-conversion-cta]').getAttribute('data-conversion-cta') : null);
    var section = link.closest('section');
    var context = explicitLocation || (section && section.id ? section.id : 'site');

    if (href.indexOf('/know-how/checklista-agent-ai/') === 0) {
      window.innovaTrack('cta_click', { cta_target: 'checklist', cta_location: context });
      return;
    }

    if (href === '#kontakt' || href.endsWith('#kontakt')) {
      window.innovaTrack('cta_click', { cta_target: 'contact', cta_location: context });
      return;
    }

    if (link.getAttribute('data-cta') === 'nav_cross_media' || link.getAttribute('data-cta') === 'mobile_nav_cross_media' || href === './cross-media/' || href === '/cross-media/') {
      window.innovaTrack('cta_click', { cta_target: 'cross_media', cta_location: context });
      return;
    }

    if (href.indexOf('mailto:') === 0) {
      window.innovaTrack('mailto_click', { link_context: context });
      return;
    }

    if (href.indexOf('tel:') === 0) {
      window.innovaTrack('phone_click', { link_context: context });
      return;
    }

    try {
      var url = new URL(link.href);
      if (url.hostname === 'linkedin.com' || url.hostname.endsWith('.linkedin.com')) {
        window.innovaTrack('linkedin_click', { link_context: context });
      }
    } catch (error) {
      // Ignore malformed URLs; navigation continues normally.
    }
  });
})();
