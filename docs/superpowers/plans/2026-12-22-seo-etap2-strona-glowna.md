# Strona główna: SEO etap 2, plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Usługi mają zrozumiałe opisy w nagłówkach, strona główna prowadzi do checklisty w dwóch nowych miejscach, a font ładuje się z własnej domeny.

**Architecture:** Manrope (jeden plik zmienny na zakres znaków) trafia do `assets/fonts/`, `@font-face` do `site.css`. Opisy i linki to nowe klucze i18n na istniejącej stronie głównej. Kliknięcia w checklistę mierzy wspólny `analytics.js`.

**Tech Stack:** statyczny HTML, CSS, vanilla JS, testy Node (`npm run check`), GitHub Pages.

**Spec:** `_wyniki/2026-12-22_plan-seo-geo-checklista-i-strona-glowna.md`, etap 2 (2.1–2.3).

## Global Constraints

- Gałąź `feature/seo-etap2-strona-glowna`. **Żadnych `git commit`, `git push`, `git stash`, `git reset` ani cofania plików.**
- Bez nowych zależności, bez nowych podstron, bez zmian w `_kontekst/`.
- Istniejące teksty PL i EN bez zmian. Nowe tylko z tego planu, dosłownie.
- Wersja `site.css` i `analytics.js` na wszystkich stronach: `?v=20261222`. `checklist.css` i `checklist.js` zostają przy `?v=20261222`.
- `site.css`: tylko kolory z palety pilnowanej przez `check-refresh.mjs`.
- Testów nie wolno osłabiać: stare wymaganie zastępuje nowe, równie ścisłe.

## Review Focus

1. Polskie znaki (ą ć ę ł ń ó ś ź ż) w każdej grubości 400–800 z Manrope, nie z fontu zastępczego.
2. Strony w podkatalogach (`/cross-media/en/`, `/know-how/checklista-agent-ai/`) i 404 pod dowolnym adresem wczytują font.
3. CSP pozwala na font z własnej domeny; zero błędów w konsoli.
4. Przełączenie na EN i z powrotem nie gubi nowych opisów ani linków.
5. Jedno kliknięcie w checklistę daje jedno zdarzenie.

---

### Task 1: Font z własnej domeny i pomiar wejść do checklisty

**Files:**
- Create: `assets/fonts/manrope-latin.woff2`, `assets/fonts/manrope-latin-ext.woff2`, `assets/fonts/OFL.txt`
- Modify: `assets/site.css`, `assets/analytics.js`, `_headers`, wszystkie strony HTML z Google Fonts lub ich domenami w CSP (także `know-how/index.html` i `404.html`)
- Test: `scripts/check-refresh.mjs`, `check-site.mjs`, `check-analytics.mjs`, `check-checklist.mjs`, `check-cross-media.mjs`

**Interfaces:**
- Produces: `cta_click` z `{ cta_target: 'checklist', cta_location: <data-cta-location lub id sekcji> }` dla linków, których `href` zaczyna się od `/know-how/checklista-agent-ai/`. Task 2 na tym polega.

- [ ] **Step 1: Pliki fontu.** Manrope v23, pliki zmienne (wszystkie grubości w jednym pliku):
  - latin: `https://fonts.gstatic.com/s/manrope/v23/xn7gYHE41ni1AdIRggexSvfedN4.woff2`
  - latin-ext: `https://fonts.gstatic.com/s/manrope/v23/xn7gYHE41ni1AdIRggmxSvfedN62Zw.woff2`
  - `OFL.txt`: licencja z repozytorium `google/fonts`, `ofl/manrope/OFL.txt`.
  Potwierdzić sygnaturę `wOF2` i to, że plik jest zmienny (różne grubości naprawdę się różnią).
- [ ] **Step 2: Testy (najpierw czerwone).**
  - Żadna strona, `site.css`, `cross-media.css` ani `_headers` nie zawiera `fonts.googleapis.com` ani `fonts.gstatic.com`.
  - `site.css` ma dwie reguły `@font-face` dla `Manrope`, `font-weight: 400 800`, `font-display: swap`, `unicode-range` jak w arkuszu Google, `url("./fonts/…")`; pliki istnieją i zaczynają się od `wOF2`.
  - CSP każdej strony i `_headers`: `font-src 'self'`.
  - Każda strona z `site.css` ma `<link rel="preload" as="font" type="font/woff2" crossorigin>` dla obu plików, ze ścieżką, która się rozwiązuje.
  - `analytics.js`: klik w checklistę daje dokładnie jedno zdarzenie o podanym payloadzie; link `#kontakt` działa jak dotąd.
- [ ] **Step 3:** `npm run check`. Oczekiwane: FAIL.
- [ ] **Step 4:** Wdrożyć. Usunąć `preconnect` i arkusze Google. 404 używa ścieżek od korzenia.
- [ ] **Step 5:** `npm run check` 6 × PASS, `git diff --check` bez uwag.
- [ ] **Step 6: Chrome.** Na 6 stronach: zero zapytań do `fonts.g*`, zero błędów w konsoli, `document.fonts.check` dla 400 i 800 z tekstem `ąćęłńóśźż`, zrzuty przed i po bez różnic w układzie. Lighthouse mobile strony głównej: 3 przebiegi przed (wersja z `main` w katalogu tymczasowym) i 3 po, podać mediany FCP i LCP.

### Task 2: Opisy usług i linki do checklisty (teksty zaakceptowane przez właściciela 2026-12-22)

**Files:** `index.html`, `assets/home.js`, `assets/site.css`, `sitemap.xml`; testy `check-refresh.mjs`, `check-checklist.mjs`

**Interfaces:** Consumes: śledzenie `cta_target: 'checklist'` z Task 1.

Nagłówek kafelka: `<h3 class="ipm-tile__title"><span data-i18n="services.s1_title">InnovaPM Strategia+</span> <span class="ipm-tile__sub" data-i18n="services.s1_sub">…</span></h3>`; opis w osobnym wierszu, mniejszy niż nazwa.

| Klucz | PL | EN |
|---|---|---|
| `services.s1_sub` | Doradztwo strategiczne i PMO | Strategy consulting and PMO |
| `services.s2_sub` | Automatyzacja procesów i wdrożenia AI | Process automation and AI implementation |
| `services.s3_sub` | Dotacje na innowacje i ulga B+R | Innovation grants and R&D tax relief |
| `services.s4_sub` | Szkolenia z AI i PM, interim management | AI and PM training, interim management |
| `services.s2_link` | Sprawdź, czy proces jest gotowy na agenta AI | Check if your process is ready for an AI agent (in Polish) |
| `cases.c1_link` | Oceń podobny proces w swojej firmie | Assess a similar process in your company (in Polish) |

Linki: `href="/know-how/checklista-agent-ai/"`, klasa `ipm-link`, `data-cta-location` odpowiednio `uslugi_checklist` (na końcu kafelka 2) i `wdrozenia_checklist` (po cytacie w opisie wdrożenia).

- [ ] Testy: dokładne teksty PL i EN, listy wyjątków w `check-refresh.mjs`, oba linki z właściwym `data-cta-location`; `lastmod` strony głównej w `sitemap.xml` = data wdrożenia; `home.js` dostaje numer wersji.
- [ ] Wdrożenie, `npm run check` 6 × PASS.
- [ ] Chrome: PL i EN, 390 / 768 / 1440 px, równe kafelki, brak przewijania w bok.

### Task 3: Kontrola jakości (orkiestrator)

- [ ] Niezależny przegląd całości, własna kontrola w Chrome, podgląd dla właściciela, pytanie o commit i push.
