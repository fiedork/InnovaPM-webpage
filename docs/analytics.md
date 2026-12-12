# InnovaPM analytics standard

## Production scope

- GA4 property: `InnovaPM` (property ID `509107239`)
- Measurement ID: `G-MVWSMYMWL1`
- Production hostname: `innova.pm`
- `www.innova.pm` and the GitHub Pages URL must redirect to `https://innova.pm/`.
- Localhost, preview deployments and other domains must not load GA4 or Cloudflare Web Analytics.

## Dual-tracking architecture (GA4 + Cloudflare Web Analytics)

The production site (`innova.pm`) runs two complementary measurement layers in parallel via [`assets/analytics.js`](../assets/analytics.js):

1. **Google Analytics 4 (`G-MVWSMYMWL1`, Consent Mode v2)** — event, funnel and lead attribution:
   - Every HTML page includes an inline Google tag bootstrap setting default consent to `'denied'` (`analytics_storage`, `ad_storage`, `ad_user_data`, `ad_personalization`) before loading `gtag.js`.
   - Stored visitor preference (`innova_cookie_consent_v2` in `localStorage`) is read on startup. If `'granted'` is already stored, `window.innovaSetAnalyticsConsent('granted')` updates consent before the single initial `page_view`, preventing duplicate hits.
   - If the visitor starts without consent (`null` or `'denied'`), the initial `page_view` is sent once in cookieless/denied mode. When the visitor later clicks **„Akceptuję”** (Accept) in the cookie banner (either via [`assets/analytics.js`](../assets/analytics.js) or [`cross-media/cross-media.js`](../cross-media/cross-media.js)), `window.innovaSetAnalyticsConsent('granted')` updates GA4 consent and fires one follow-up `page_view` so the consented session is recorded. Reopening cookie settings and accepting again in the same page session does not send a second follow-up `page_view`.
2. **Cookieless Cloudflare Web Analytics** — privacy-first aggregate traffic baseline:
   - Runs independently of cookie consent and without cookies or personal data, giving baseline page-view visibility even for visitors who decline GA4 cookies or block Google tags.
   - Configured near the top of [`assets/analytics.js`](../assets/analytics.js) directly under `measurementId` with the active production token for `innova.pm` (`'8e175a82a0da460cbf7d78f74dd4762d'`).
   - When `cloudflareBeaconToken` is empty (`''`), no Cloudflare `<script>` tag is added to the DOM (preventing 400/failed beacon requests); with the token configured, `assets/analytics.js` injects `https://static.cloudflareinsights.com/beacon.min.js` (`defer`, `data-cf-beacon` with `{ token, spa: false }`) once per page load on `innova.pm` only.
   - Content Security Policy headers and page `<meta>` policies allow `https://static.cloudflareinsights.com` in `script-src` and `https://cloudflareinsights.com` in `connect-src`.
   - Owner setup instructions (without changing DNS or Cloudflare proxy) are in [`docs/gsc-cloudflare-setup.md`](gsc-cloudflare-setup.md).

## Business-line split (prepared 2026-09-13)

One GA4 property and one Google tag serve both pages. Do not add a second tag or property: this preserves cross-page journeys and avoids duplicate page views.

| URL pathname | content_group | service_line | form_id |
| --- | --- | --- | --- |
| `/` or `/index.html` | Doradztwo | advisory | contact |
| `/wiedza/*` | Wiedza | advisory | contact |
| `/cross-media/` and descendants | Cross-media | zpr_cross_media | cross_media |
| Other pages | Pozostale | other | — |

The shared tag sets grouping before its automatic page view and attaches it to every `innovaTrack` event, including mail and telephone clicks. Query parameters do not change the group. `content_group` is the built-in Content group dimension; no custom definition is needed. Register event-scoped `service_line` (Linia biznesowa) and `form_id` (Formularz).

Use page-path filters for separate reports: homepage `^/(index\\.html)?$`; knowledge guides `^/wiedza(/.*)?$`; cross-media `^/cross-media(/.*)?$`. They work on historical page-path data too. New custom dimensions only populate after deployment and processing; they do not backfill history. Users visiting both pages may appear in both reports, so their totals are not additive. Select `generate_lead` in the key-event metric when comparing genuine inquiries, rather than the historical all-key-events total.

Cross-media additionally sends `media_brand_click`, `form_start`, `form_submit_attempt` and `form_error`. These are diagnostic, not conversions. A successful Formspree response sends exactly one `generate_lead`; failures do not. Avoid summing automatic Enhanced Measurement form events with custom form events as distinct leads. No form values or uploaded filenames are added to analytics by the custom tracking code.

Reference: https://support.google.com/analytics/answer/11523339 and https://support.google.com/analytics/answer/13844077

## Event definitions

| Event | Meaning | Key event |
| --- | --- | --- |
| `generate_lead` | Contact form accepted successfully by Formspree | Yes |
| `form_start` | Visitor starts the contact form; collected by GA4 Enhanced Measurement | No |
| `cta_click` | Visitor selects a consultation CTA | No |
| `mailto_click` | Visitor selects the email contact link | No |
| `phone_click` | Visitor selects the telephone contact link | No |
| `linkedin_click` | Visitor selects an InnovaPM LinkedIn link | No |
| `qualify_lead` | Lead confirmed as qualified in the sales process | Yes, only after a CRM or server-side integration exists |

`first_visit`, clicks and form starts are diagnostic events, not business conversions. Event parameters must never contain names, email addresses, telephone numbers, message text or other personal data.

## UTM convention

Every external campaign link must include `utm_source`, `utm_medium` and `utm_campaign`. Use lowercase ASCII values (`[a-z0-9_-]+`, no spaces, non-ASCII characters or PII); host must be `https://innova.pm`, and paths must match `sitemap.xml` (`/`, `/wiedza/diagnostyka-fazy-zero/`, `/wiedza/wdrozenie-ai-msp/`, `/wiedza/dotacje-feng-sciezka-smart/`, `/wiedza/lekkie-pmo-msp/`, `/cross-media/`, `/cross-media/en/`, `/polityka-prywatnosci/`). Do not add UTMs to internal links.

Pattern:

```text
https://innova.pm/?utm_source=<source>&utm_medium=<medium>&utm_campaign=<yyyy-mm_offer_audience>&utm_content=<placement>
```

Examples:

```text
https://innova.pm/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-09_pmo_msp&utm_content=founder_post
https://innova.pm/?utm_source=newsletter&utm_medium=email&utm_campaign=2026-09_ai_audit&utm_content=primary_cta
```

Allowed `utm_medium` values:

- `organic_social`
- `paid_social`
- `email`
- `referral`
- `cpc`

### Generator and validation CLI (`npm run utm`)

[`scripts/utm.mjs`](../scripts/utm.mjs) provides a zero-dependency generator/validator (`buildUtmUrl`, `validateUtmParams`), and [`scripts/check-utm.mjs`](../scripts/check-utm.mjs) runs as part of `npm run check` to enforce UTM rules and verify that no internal link in HTML (`index.html`, `404.html`, `polityka-prywatnosci/index.html`, `cross-media/index.html`, `cross-media/en/index.html`, `wiedza/*/index.html`) or site scripts (`assets/home.js`, `assets/knowledge.js`, `cross-media/cross-media.js`) contains `utm_` parameters.

Print all ready-to-copy LinkedIn presets:

```bash
npm run utm
```

Build and validate a custom campaign URL:

```bash
npm run utm -- --path / --source linkedin --medium organic_social --campaign 2026-12_offer_audience --content post_cta
```

Validate an existing URL:

```bash
npm run utm -- --validate "https://innova.pm/cross-media/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_cross_media_zpr&utm_content=post_cta"
```

### Ready-to-copy LinkedIn UTM presets

LinkedIn mobile apps frequently strip the `Referer` header, which causes untagged traffic to fall into `(direct) / (none)` in GA4. Always use these UTM links (also printed by `npm run utm`) on profiles and posts:

| Placement | URL |
| --- | --- |
| Profil prywatny LinkedIn (`linkedin.com/in/kfiedorowicz`) | `https://innova.pm/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_linkedin_profile&utm_content=founder_profile` |
| Profil firmowy InnovaPM (`linkedin.com/company/innovapmconsulting`) | `https://innova.pm/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_linkedin_company&utm_content=company_profile` |
| Post LinkedIn — doradztwo strategiczne, technologia i AI (`/`) | `https://innova.pm/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_doradztwo_msp&utm_content=post_cta` |
| Post LinkedIn — kampanie cross-media ZPR (`/cross-media/`) | `https://innova.pm/cross-media/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_cross_media_zpr&utm_content=post_cta` |
| Post LinkedIn — Diagnostyka fazy zero (`/wiedza/diagnostyka-fazy-zero/`) | `https://innova.pm/wiedza/diagnostyka-fazy-zero/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_diagnostyka_fazy_zero&utm_content=post` |
| Post LinkedIn — Wdrożenie AI w MŚP (`/wiedza/wdrozenie-ai-msp/`) | `https://innova.pm/wiedza/wdrozenie-ai-msp/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_ai_pilot_msp&utm_content=post` |
| Post LinkedIn — Dotacje FENG i Ścieżka SMART (`/wiedza/dotacje-feng-sciezka-smart/`) | `https://innova.pm/wiedza/dotacje-feng-sciezka-smart/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_dotacje_feng_smart&utm_content=post` |
| Post LinkedIn — Lekkie PMO w MŚP (`/wiedza/lekkie-pmo-msp/`) | `https://innova.pm/wiedza/lekkie-pmo-msp/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-12_lekkie_pmo_msp&utm_content=post` |

Before publication, verify the final URL in a private browser window and confirm the source, medium and campaign in GA4 Realtime or DebugView.
