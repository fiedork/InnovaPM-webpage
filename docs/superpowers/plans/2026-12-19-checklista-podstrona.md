# Checklista AI — przeniesienie na podstronę: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Przenieść gotową checklistę z sekcji strony głównej na osobną podstronę `https://innova.pm/know-how/checklista-agent-ai/`.

**Architecture:** Statyczna strona (GitHub Pages, bez kroku budowania). Podstrona powstaje z szablonu `polityka-prywatnosci/index.html` (prosty nagłówek, stopka `ipm-footer--doc`, baner cookies obsługiwany przez `analytics.js`) i dostaje 1:1 obecną sekcję `#checklista-agent-ai`. Strona główna traci sekcję; zapowiedź w Know-how linkuje do podstrony; CTA podstrony prowadzi do `/?priorytet=ai#kontakt`, a `home.js` ustawia wtedy priorytet w formularzu.

**Tech Stack:** HTML/CSS/vanilla JS, testy Node 20 `scripts/check-*.mjs` przez `npm run check`.

**Spec:** `docs/superpowers/specs/2026-12-19-checklista-agent-ai-design.md` — sekcja „Zmiana 2026-12-19 … osobna podstrona” (nadrzędna wobec wcześniejszych punktów 1, 3, 4, 5, 7). Stan wyjściowy: niezacommitowana implementacja wariantu A na gałęzi `feature/checklista-agent-ai` (plan `docs/superpowers/plans/2026-12-19-checklista-agent-ai.md`, zadania 1–5).

## Global Constraints

- Gałąź `feature/checklista-agent-ai`; **żadnych commitów** ani zmian stanu git (właściciel: jeden commit na końcu po teście).
- Logika, teksty, wygląd `ipm-ckl-`, druk, kopiowanie, reset, zdarzenia GA4 checklisty bez zmian, poza tym, co nazywa zadanie.
- Podstrona tylko PL; bez `data-i18n` na podstronie.
- Podstrona: `canonical` = `https://innova.pm/know-how/checklista-agent-ai/`, `robots: index,follow`, w `sitemap.xml`; `<title>`/OG jak obecnie w `know-how/checklista-agent-ai/index.html`.
- `/know-how/` dalej przekierowuje na `/#know-how` (plik `know-how/index.html` bez zmian).
- Grupa treści GA4 dla ścieżek `/know-how/…`: `content_group: 'Know-how'`, `service_line: 'advisory'`.
- CTA podstrony: `href="/?priorytet=ai#kontakt"`, `data-cta-location="checklist"`; preselekcja tylko gdy `#challenge` puste, opcja `option[data-i18n="contact.ch2"]`.
- Zmieniony `assets/analytics.js` → `?v=20261219` na wszystkich stronach, które go ładują.

## Review Focus

1. Wejście z CTA podstrony, gdy w przeglądarce zapisany jest język EN (`innovapm-lang=en`) — formularz ma wybrać angielską opcję AI, nie wyczyścić pola. Test: Task 7 (asercja `contact.ch2` + `selected` w `home.js`) + krok ręczny.
2. `/?priorytet=ai` gdy odwiedzający wcześniej wybrał inny priorytet (np. po powrocie) — wybór zostaje. Test: Task 7 asercja „tylko gdy puste”.
3. Druk przyciskiem na podstronie — bez nagłówka, stopki i banera cookies; Ctrl+P bez zmian. Test: Task 6 asercje selektorów druku + krok ręczny.
4. Strona główna po usunięciu sekcji — żadnych osieroconych odwołań (`checklist.css/js`, `ckl.en_note`, `#checklista-agent-ai`). Test: Task 6 asercje.
5. Grupy treści GA4 dla `/`, `/cross-media/`, `/polityka-prywatnosci/` bez zmian po dodaniu `Know-how`. Test: Task 7 rozszerzenie tabeli w `check-analytics.mjs`.

---

### Task 6: Podstrona checklisty i sprzątanie strony głównej

**Files:**
- Modify (przepisać z przekierowania na stronę): `know-how/checklista-agent-ai/index.html`
- Modify: `index.html`, `assets/home.js`, `assets/checklist.css`, `assets/checklist.js`, `sitemap.xml`
- Modify (testy): `scripts/check-checklist.mjs`, `scripts/check-refresh.mjs`, `scripts/check-site.mjs`

**Interfaces:**
- Consumes: istniejąca sekcja `<section id="checklista-agent-ai" …>` … `</section><!-- /checklista-agent-ai -->` z `index.html` (przenoszona bez zmian poza nagłówkiem i notką EN), `assets/checklist.css`, `assets/checklist.js`.
- Produces: strona `know-how/checklista-agent-ai/index.html` zawierająca sekcję, `<a id="ipm-ckl-cta" href="/?priorytet=ai#kontakt" …>`; zapowiedź na stronie głównej `<a href="/know-how/checklista-agent-ai/" class="ipm-ckl-teaser …" data-cta-location="knowhow_teaser">`.

- [ ] **Step 1: Przepisz asercje w `scripts/check-checklist.mjs`**

Sekcję-asercje z `index.html` przenieś na podstronę (`const page = read('know-how/checklista-agent-ai/index.html')`) i dodaj:

```js
// podstrona
ok(/<section id="checklista-agent-ai"[^>]*class="[^"]*ipm-ckl/.test(page));
ok(/<h1[^>]*id="ipm-ckl-title"/.test(page));
ok(!/data-i18n=/.test(page));
ok(/<link rel="canonical" href="https:\/\/innova\.pm\/know-how\/checklista-agent-ai\/"\s*\/?>/.test(page));
ok(/<meta name="robots" content="index,follow"/.test(page));
ok(!/http-equiv="refresh"/.test(page) && !/location\.replace/.test(page));
ok(page.includes('/assets/checklist.css?v=20261219') && page.includes('<script src="/assets/checklist.js?v=20261219" defer></script>'));
ok(page.includes('href="/?priorytet=ai#kontakt"') && /id="ipm-ckl-cta"[^>]*data-cta-location="checklist"|data-cta-location="checklist"[^>]*id="ipm-ckl-cta"/.test(page));
ok(page.includes('id="cookie-banner"') && page.includes('href="/#know-how"'));
// strona główna
ok(!html.includes('<section id="checklista-agent-ai"') && !html.includes('href="#checklista-agent-ai"'));
ok(!html.includes('checklist.css') && !html.includes('checklist.js'));
ok(!read('assets/home.js').includes('ckl.en_note'));
ok(/href="\/know-how\/checklista-agent-ai\/"[^>]*class="[^"]*ipm-ckl-teaser|class="[^"]*ipm-ckl-teaser[^"]*"[^>]*href="\/know-how\/checklista-agent-ai\/"/.test(html));
ok(read('sitemap.xml').includes('<loc>https://innova.pm/know-how/checklista-agent-ai/</loc>'));
ok(!read('sitemap.xml').includes('<loc>https://innova.pm/know-how/</loc>'));
// druk: obce selektory tylko te z podstrony
const FOREIGN_OK = new Set(['checklista-agent-ai', 'cookie-banner', 'ipm-page']);
```

Usuń asercje, które przestają obowiązywać: redirect `know-how/checklista-agent-ai/index.html` (zostaje test redirectu `know-how/index.html` → `/?a=1#know-how`), `ckl.en_note` w `index.html`/`home.js` (zastąpione asercją braku), sekcja w `index.html`, `'Transformacja cyfrowa i AI'`/`contact.ch2` w `checklist.js` (przenosi się do Task 7 — tu dodaj `ok(!js.includes('getElementById(\'challenge\')'))`).

- [ ] **Step 2: Uruchom — ma nie przejść.** Run: `node scripts/check-checklist.mjs` → FAIL.

- [ ] **Step 3: Zbuduj podstronę `know-how/checklista-agent-ai/index.html`**

Kopia szkieletu `polityka-prywatnosci/index.html` (head: CSP, ikona, fonty, `site.css?v=20261215`, inline Google tag, `analytics.js` — wersję zmienia Task 7, tu `?v=20261211`; body: skip-link, `.ipm-page`, nagłówek, stopka `ipm-footer--doc`, baner cookies) z: `<title>`, description, OG/Twitter skopiowanymi z obecnego pliku; `canonical` i `og:url` = adres podstrony; `robots index,follow`; link nagłówka „← Wróć do Know-how” → `/#know-how`; `<link rel="stylesheet" href="/assets/checklist.css?v=20261219">`, `<script src="/assets/reveal.js" defer></script>`, `<script src="/assets/checklist.js?v=20261219" defer></script>`. W `<main id="main">` sekcja przeniesiona z `index.html`: `<h2 id="ipm-ckl-title">` → `<h1 id="ipm-ckl-title" class="ipm-ckl-title">` (wygląd jak dotychczasowy h2 — styl `.ipm-ckl-title` w `checklist.css`, rozmiar jak `h2` z `site.css:103`), notka EN usunięta, CTA `href="/?priorytet=ai#kontakt"`.

- [ ] **Step 4: Sprzątanie strony głównej**: usuń z `index.html` sekcję (od `<section id="checklista-agent-ai"` do `<!-- /checklista-agent-ai -->`) i linki do `checklist.css`/`checklist.js`; zapowiedź `href="/know-how/checklista-agent-ai/"`; usuń `'ckl.en_note'` z `assets/home.js`; w `scripts/check-refresh.mjs` usuń wycinanie sekcji (zostają dopuszczenia tekstów i kluczy zapowiedzi).

- [ ] **Step 5: `assets/checklist.js`**: usuń obsługę klika CTA (preselekcja `#challenge` — przenosi się do `home.js` w Task 7). **`assets/checklist.css`**: usuń `.ipm-ckl__en-note`; reguły druku z klasą `body.ipm-ckl-printing` przepisz na strukturę podstrony — ukryj `.ipm-page > header`, `.ipm-page > footer`, `#cookie-banner` (obce selektory wyłącznie z `FOREIGN_OK`).

- [ ] **Step 6: `sitemap.xml`**: dodaj wpis `https://innova.pm/know-how/checklista-agent-ai/` (`lastmod` 2026-12-19, `changefreq` monthly, `priority` 0.7). **`scripts/check-site.mjs`**: dodaj `know-how/checklista-agent-ai/index.html` do `pagesHtml`, `htmlPagesWithAnalytics` (`/assets/analytics.js?v=20261211` — Task 7 podbija) i listy stron z inline Google tag.

- [ ] **Step 7: Uruchom testy.** Run: `npm run check` → zielono.

- [ ] **Step 8: Sprawdzenie ręczne** (`python3 -m http.server` na wolnym porcie innym niż 8791): `/know-how/checklista-agent-ai/` — strona z nagłówkiem, checklistą, stopką, baner cookies; zapowiedź na stronie głównej otwiera podstronę; strona główna nie ma sekcji checklisty; `/know-how/` → `/#know-how`. Zatrzymaj serwer.

---

### Task 7: Grupa treści GA4 „Know-how” i preselekcja priorytetu z CTA

**Files:**
- Modify: `assets/analytics.js`, `assets/home.js`, `index.html`, `404.html`, `polityka-prywatnosci/index.html`, `cross-media/index.html`, `cross-media/en/index.html`, `know-how/checklista-agent-ai/index.html` (wersja `analytics.js`)
- Modify (testy): `scripts/check-analytics.mjs`, `scripts/check-site.mjs`, `scripts/check-checklist.mjs`

**Interfaces:**
- Consumes: podstrona i CTA z Task 6.
- Produces: `pageContext` w `analytics.js` z `content_group: 'Know-how'`, `service_line: 'advisory'` dla `/^\/know-how(?:\/|$)/`; w `home.js` obsługa `?priorytet=ai`.

- [ ] **Step 1: Testy**
  - `scripts/check-analytics.mjs` (tabela ścieżek ~linia 181): dopisz `['/know-how/checklista-agent-ai/', 'Know-how', 'advisory']` i `['/know-how/', 'Know-how', 'advisory']`; istniejące wiersze bez zmian.
  - `scripts/check-site.mjs`: wszystkie oczekiwane `analytics.js?v=20261211` → `?v=20261219`.
  - `scripts/check-checklist.mjs`:
    ```js
    const homeJs = read('assets/home.js');
    ok(/priorytet/.test(homeJs) && homeJs.includes('contact.ch2'));
    ok(/!\s*challenge\.value|challenge\.value\s*===\s*''/.test(homeJs)); // tylko gdy puste
    for (const f of ['index.html','404.html','polityka-prywatnosci/index.html','cross-media/index.html','cross-media/en/index.html','know-how/checklista-agent-ai/index.html']) ok(read(f).includes('analytics.js?v=20261219'), f);
    ```
- [ ] **Step 2: Uruchom — ma nie przejść.** Run: `npm run check` → FAIL (analytics, site, checklist).
- [ ] **Step 3: `assets/analytics.js`**: `var isKnowHow = /^\/know-how(?:\/|$)/.test(path);` i w `pageContext` gałąź `Know-how`/`advisory` (kolejność: media → know-how → home → pozostałe).
- [ ] **Step 4: `assets/home.js`**: po inicjalizacji formularza — jeśli `new URLSearchParams(location.search).get('priorytet') === 'ai'` i `#challenge` ma pustą wartość, zaznacz `option[data-i18n="contact.ch2"]` (`opt.selected = true`), działa niezależnie od języka (EN przepisuje wartości opcji). Bez zmian w adresie URL.
- [ ] **Step 5: Wersje**: `analytics.js?v=20261211` → `?v=20261219` w 6 plikach HTML.
- [ ] **Step 6: Uruchom testy.** Run: `npm run check` → zielono.
- [ ] **Step 7: Sprawdzenie ręczne** (lokalnie): klik CTA na podstronie → strona główna, sekcja Kontakt, priorytet „Transformacja cyfrowa i AI”; to samo po zapisaniu EN (`localStorage innovapm-lang=en`) → „Digital transformation and AI”; z wcześniej wybranym innym priorytetem → bez zmiany.

---

### Task 8: Weryfikacja końcowa (kontroler)

- [ ] **Step 1:** `npm run check` → zielono.
- [ ] **Step 2:** Zrzuty do `_wyniki/2026-12-19_checklista-agent-ai-zrzuty/` (nadpisać): podstrona 1440/390 (pusta, STOP, WARUNKOWO, GO), druk z podstrony, Know-how z zapowiedzią; długość strony głównej wróciła do stanu sprzed sekcji.
- [ ] **Step 3:** `STATUS.md` (lokalnie): stan.
