# Odświeżenie wizualne innova.pm — plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Przepisać wygląd strony głównej, `/cross-media/` (PL, EN), `404.html` i `/polityka-prywatnosci/` w kierunku A („duże doradztwo” + portret), bez zmiany treści, logo i palety.

**Architecture:** Statyczne HTML bez buildu. Jeden wspólny arkusz `assets/site.css` zastępuje skompilowany Tailwind i arkusze łatane; markup każdej sekcji przepisany na czyste klasy BEM-owe z prefiksem `ipm-`. Nowy skrypt `scripts/check-refresh.mjs` pilnuje, że treść, identyfikatory, klucze i18n i kontrakty JS/analityki są takie jak w bazie (`507a112`).

**Tech Stack:** HTML, CSS (custom properties), vanilla JS (IntersectionObserver), Node 20 (skrypty walidacji, bez zależności), `ffmpeg` + `cwebp` (zdjęcia), headless Chrome (zrzuty).

**Spec:** [`docs/superpowers/specs/2026-12-15-visual-refresh-design.md`](../specs/2026-12-15-visual-refresh-design.md) + makieta [`2026-12-15-visual-refresh-mockup.html`](../specs/2026-12-15-visual-refresh-mockup.html). Wykonawca czyta oba.

## Global Constraints

- Treść bez zmian: wszystkie widoczne słowa każdej strony jak w `507a112`; jedyne dodane teksty to `alt` zdjęć i sześć kluczy `cases.c1–c3_stat_val/lbl` (PL i EN) — wartości dokładnie jak w specu.
- Każdy element z `data-i18n` nie ma elementów potomnych (home.js podmienia `textContent`).
- Zachowane wszystkie `id` z bazy oraz wszystkie wartości `data-cta-location`, `data-cta`, `data-conversion-cta`, klasa `cta-primary`, ID formularzy i pól, `#cookie-banner` + przyciski.
- `/cross-media/`: tłumaczenie EN działa przez dopasowanie całych węzłów tekstowych do kluczy `cross-media/translations.js` — każdy taki tekst musi pozostać jednym, niepodzielonym węzłem tekstowym.
- Paleta wyłącznie: `#020617`, `#0c2340`, `#0f172a`, `#475569`, `#64748b`, `#e2e8f0`, `#f1f5f9`, `#f7f5ef`, `#ffffff`, `#0369a1`, `#075985`, `#38bdf8`, `#e0f2fe`, `#94a3b8` (+ przezroczystości).
- Font: Manrope 400;500;600;700;800 z Google Fonts (`display=swap`); Inter nigdzie.
- Logo bez zmian (`assets/innova-logo-cropped.*`) na białym nagłówku.
- Bez frameworka, bez kroku budowania; head (title, meta, canonical, OG, JSON-LD, inline Google tag, CSP) bez zmian poza linkami do CSS/fontów; dokładnie jeden `<h1>` na stronę.
- Anty-wzorce zakazane: blur/szkło, poświaty, gradientowe plamy, przyciski-pigułki, `transform: scale` na hover elementów UI, małe miniatury zdjęć jako ikony, karty z radiusem > 4px i rozmytym cieniem.
- Ruch tylko jako progressive enhancement: bez JS i przy `prefers-reduced-motion: reduce` cała treść widoczna od razu. Nagłówki sekcji, kafle, wiersze i kroki w Task 4–10 dostają klasę `ipm-reveal`.
- Numeracja: numery już obecne w bazie jako tekst (np. `01–04` w „Jak działamy”) zostają tekstem; każda nowa numeracja wyłącznie przez CSS `counter()` — inaczej `check-refresh` zgłosi dodane słowa.
- `npm run check` przechodzi po każdym zadaniu.
- Delegowanie: zadania oznaczone **[Sonnet]** — subagent Claude `model: sonnet`; **[Hydrogen]** — T3 `delegate_task`, provider `antigravity`, model `gemini-4-hydrogen`, `thought_level: high`.

## Review Focus

1. Przełączenie PL→EN→PL na stronie głównej: każdy tekst (także nowe podpisy wdrożeń) się zmienia i wraca; nic nie znika — test: `check-refresh` sprawdza brak dzieci w elementach `data-i18n` i obecność EN dla każdego klucza (Task 1), ręczny test w Task 12.
2. Menu mobilne i ikony: `home.js` przełącza `hidden` (atrybut) i klasę `.hidden` — nowy CSS nie może nadpisać `display` elementu z `[hidden]` — test w Task 3.
3. Baner cookies (`analytics.js` ustawia `style.display`) na 390 px nie może być przykryty przez przypięte CTA mobilne `#mobile-sticky-cta` — test w Task 3 (zrzut 390 px z banerem).
4. Polskie długie słowa i duże nagłówki przy 320 px (H1 hero, „Kompetencje360”, „doradczo-wdrożeniowe”) bez poziomego przewijania — test: zrzut 320 px w Task 4 i Task 12, `overflow-wrap` w Task 3.
5. Zdjęcie hero nie załadowało się / ładuje się wolno: biały tekst czytelny (granatowe tło awaryjne), brak przesunięć układu — test w Task 4 (`check-refresh`: `width`/`height` na każdym `<img>`, tło hero w CSS) .

---

## Struktura plików

| Plik | Odpowiedzialność |
|---|---|
| `assets/site.css` (nowy) | tokeny, baza, typografia, layout, komponenty wszystkich stron |
| `assets/reveal.js` (nowy) | animacje wejścia przy przewijaniu (IntersectionObserver) |
| `assets/photos/*.webp` (nowe) | zdjęcia w wariantach szerokości |
| `index.html` | markup strony głównej przepisany sekcja po sekcji |
| `assets/home.js` | tylko dopisanie 6 kluczy EN (`cases.c*_stat_*`) |
| `cross-media/index.html`, `cross-media/en/index.html` | nowy markup/klasy, te same węzły tekstowe |
| `404.html`, `polityka-prywatnosci/index.html` | nowe fonty, nagłówek, stopka, styl treści |
| `scripts/check-refresh.mjs` (nowy) + `scripts/fixtures/refresh-baseline.json` (nowy) + `scripts/make-refresh-baseline.mjs` (nowy) | strażnik treści i kontraktów |
| `scripts/check-site.mjs` | wymagania `card-system.css`/`card-images` zastąpione wymaganiami `site.css`/`assets/photos` |
| `scripts/screens.sh` (nowy) | zrzuty ekranu stron w 320/390/768/1440 px |
| `docs/card-image-sources.md` | źródła i licencje nowych zdjęć |

Klasy: prefiks `ipm-`, BEM (`ipm-hero__title`, `ipm-tile--wide`). Sekcje: `<section class="ipm-section ipm-section--light|--navy|--mist" id="…">`, kontener `.ipm-container` (max 1200 px, padding 20/40 px).

---

### Task 1 [Hydrogen]: Strażnik treści i kontraktów + skrypt zrzutów

**Files:**
- Create: `scripts/make-refresh-baseline.mjs`, `scripts/fixtures/refresh-baseline.json`, `scripts/check-refresh.mjs`, `scripts/screens.sh`
- Modify: `package.json` (dopisz `node scripts/check-refresh.mjs` na końcu skryptu `check`)

**Interfaces:**
- Produces: `npm run check` uruchamia `check-refresh.mjs`; stała `ALLOWED_ADDED_TEXT` (lista PL stringów) i `ALLOWED_NEW_I18N_KEYS` w `check-refresh.mjs` — Task 7 je wypełnia; `scripts/screens.sh <page-path> <out-prefix>` → `<out-prefix>-{320,390,768,1440}.png`.

- [ ] **Step 1: Napisz `make-refresh-baseline.mjs`.** Dla stron `index.html`, `cross-media/index.html`, `cross-media/en/index.html`, `404.html`, `polityka-prywatnosci/index.html` czyta `git show 507a112:<page>` i zapisuje do fixture per strona: `words` (posortowana lista słów widocznego tekstu: usuń `<script>`, `<style>`, komentarze, tagi; zdekoduj `&amp; &nbsp; &quot; &#39; &lt; &gt;`; podziel po białych znakach), `ids` (posortowane unikalne), `i18n` (mapa klucz→tekst przycięty i ze zredukowanymi spacjami), `ctaLocations` (posortowana lista wartości `data-cta-location` i `data-cta`).
- [ ] **Step 2: Wygeneruj fixture.** Run: `node scripts/make-refresh-baseline.mjs` → Expected: `scripts/fixtures/refresh-baseline.json` z 5 stronami, `index.html.i18n` ma > 200 kluczy.
- [ ] **Step 3: Napisz `check-refresh.mjs`** z asercjami (każda błąd → komunikat, na końcu `process.exit(1)` jeśli są błędy; inaczej `Refresh check passed (…)`):
  - `words` bieżącej strony, po usunięciu słów z `ALLOWED_ADDED_TEXT` (początkowo `[]`), równe multizbiorowi z fixture (raportuj brakujące i nadmiarowe słowa, max 20);
  - każdy `id` z fixture istnieje;
  - mapa `i18n` równa fixture, z wyjątkiem kluczy z `ALLOWED_NEW_I18N_KEYS` (początkowo `[]`), które muszą istnieć;
  - `ctaLocations` z fixture ⊆ bieżące;
  - żaden element z `data-i18n` w `index.html` nie zawiera `<` w swojej treści (brak dzieci);
  - każdy klucz `data-i18n` z `index.html` ma wpis `'klucz':` w słowniku EN w `assets/home.js`;
  - każdy klucz z `cross-media/translations.js` (obiekt `window.crossMediaEnglish`) występuje w `cross-media/index.html` jako cały węzeł tekstowy (`>\s*KEY\s*<`) albo wartość atrybutu (`="KEY"`) po normalizacji spacji — klucze, których nie ma już w bazie `507a112`, zapisz w fixture jako `crossMediaKnownMissing` i pomiń.
- [ ] **Step 4: Uruchom na niezmienionym repo.** Run: `npm run check` → Expected: wszystkie skrypty `passed`, w tym `Refresh check passed`.
- [ ] **Step 5: Sprawdź, że strażnik łapie zmianę.** Tymczasowo zmień w `index.html` słowo „Chaos” na „Chaosy” → Run: `node scripts/check-refresh.mjs` → Expected: FAIL z „Chaos”/„Chaosy” w raporcie. Cofnij zmianę (`git checkout -- index.html`).
- [ ] **Step 6: Napisz `scripts/screens.sh`.** Uruchamia `python3 -m http.server 8790` w katalogu repo, dla 768 i 1440 robi `--screenshot` headless Chrome (`--headless=new --hide-scrollbars --virtual-time-budget=5000 --window-size=W,6000`); dla 320 i 390 tworzy tymczasowy `_frame-W.html` z `<iframe src="/<page>" style="width:Wpx;height:6000px;border:0">` (Chrome nie zejdzie poniżej ~500 px okna) i robi zrzut okna 520×6000; potem usuwa pliki tymczasowe i zatrzymuje serwer. Wyniki do `$OUT-<W>.png`.
- [ ] **Step 7: Sprawdź skrypt.** Run: `bash scripts/screens.sh index.html /private/tmp/claude-501/-Users-fiedork-InnovaPM-webpage/c5d79451-5491-43f1-a3ea-cf26206744c3/scratchpad/base` → Expected: 4 pliki PNG, `git status` bez `_frame-*.html`.
- [ ] **Step 8: Commit.** `git add package.json scripts/check-refresh.mjs scripts/make-refresh-baseline.mjs scripts/fixtures/refresh-baseline.json scripts/screens.sh && git commit -m "test(refresh): strażnik treści, i18n i kontraktów + zrzuty ekranu"`

---

### Task 2 [Sonnet]: Zestaw zdjęć (równolegle z Task 1 i 3) — kończy się akceptacją właściciela

**Files:**
- Create: `assets/photos/<slot>-<w>.webp`, `docs/superpowers/specs/2026-12-15-photos-contact-sheet.html`
- Modify: `docs/card-image-sources.md` (nowa sekcja „Zdjęcia odświeżenia 2026-12” z tabelą: plik → strona źródłowa → licencja)

**Interfaces:**
- Produces (nazwy slotów i szerokości, używane w Task 4–9): `hero` (640/1280/1920, proporcja ~16:9), `service-strategy`, `service-digital`, `service-finance`, `service-training`, `coop-b2b`, `coop-interim`, `case-support`, `case-saas`, `case-oze`, `knowhow-photo` (każdy 480/960, proporcja 4:5 dla usług, 3:2 pozostałe). Ścieżka: `assets/photos/<slot>-<w>.webp`.

- [ ] **Step 1: Wybierz po 2 kandydatów na slot** z Unsplash lub Pexels (licencja komercyjna, bez atrybucji). Kryteria ze specu: prawdziwi ludzie przy realnej pracy, naturalne światło, chłodna tonacja, spójny styl; bez klisz (uścisk dłoni, puzzle, żarówka w dłoni, hologramy, wskazywanie ekranu); bez widocznych cudzych logotypów. Tematy: hero — zarząd/warsztat strategiczny; Strategia+ — praca nad planem/tablicą; Cyfrowy Skok — praca z danymi/systemem; Finansowy Impuls — analiza finansowa/dokumenty; Kompetencje360 — szkolenie/warsztat; B2B — rozmowa przy stole; Interim — lider z zespołem; case-support — serwis/obsługa techniczna; case-saas — zespół produktowy; case-oze — energetyka OZE (farma PV/wiatrowa lub hala); knowhow-photo — praca koncepcyjna/notatki.
- [ ] **Step 2: Pobierz oryginały** (≥ 2400 px szerokości) do scratchpad, nie do repo.
- [ ] **Step 3: Ujednolić i przekonwertuj.** Dla każdego pliku: `ffmpeg -i in.jpg -vf "scale=W:-2,crop=…,eq=saturation=0.78:contrast=1.04:brightness=-0.01,colorbalance=bs=0.05:bm=0.03:bh=0.02" -q:v 2 tmp.png` i `cwebp -q 78 -m 6 tmp.png -o assets/photos/<slot>-<W>.webp`. Te same parametry gradingu dla wszystkich.
- [ ] **Step 4: Sprawdź rozmiary.** Run: `ls -l assets/photos/` → Expected: `hero-1920.webp` ≤ 250 KB, każdy `*-960.webp` ≤ 140 KB.
- [ ] **Step 5: Zbuduj contact sheet** `2026-12-15-photos-contact-sheet.html`: siatka slotów, po 2 kandydatów na slot (A/B), podpis slotu, link do źródła. Pokaż właścicielowi (`html_preview` → `html_render`).
- [ ] **Step 6: CHECKPOINT właściciela.** Właściciel wybiera A/B per slot lub prosi o wymianę. Zostaw w `assets/photos/` tylko wybrane, uzupełnij `docs/card-image-sources.md`.
- [ ] **Step 7: Commit.** `git add assets/photos docs/card-image-sources.md docs/superpowers/specs/2026-12-15-photos-contact-sheet.html && git commit -m "feat(photos): spójny zestaw zdjęć odświeżenia (WebP, warianty szerokości)"`

---

### Task 3 [Sonnet]: Fundament `site.css`, head, nagłówek, stopka, baner, ruch

**Files:**
- Create: `assets/site.css`, `assets/reveal.js`
- Modify: `index.html` (head: linki CSS i font; nagłówek; stopka; `#cookie-banner`; `#mobile-sticky-cta`; `<script src="./assets/reveal.js" defer>`), `scripts/check-site.mjs`, `scripts/check-refresh.mjs`

**Interfaces:**
- Produces (używane przez Task 4–10):
  - tokeny `:root`: `--ipm-navy #020617`, `--ipm-navy-2 #0c2340`, `--ipm-ink #0f172a`, `--ipm-text #475569`, `--ipm-muted #64748b`, `--ipm-line #e2e8f0`, `--ipm-mist #f1f5f9`, `--ipm-paper #f7f5ef`, `--ipm-blue #0369a1`, `--ipm-blue-dark #075985`, `--ipm-sky #38bdf8`, `--ipm-sky-soft #e0f2fe`, `--ipm-grey #94a3b8`, `--ipm-font: "Manrope", system-ui, sans-serif`, `--ipm-radius: 2px`;
  - komponenty: `.ipm-container`, `.ipm-section` (+ `--light`, `--mist`, `--navy`), `.ipm-eyebrow` (+ `--on-dark`; kreska 40×2 px przed tekstem jako `::before`), `.ipm-section-head` (dwie kolumny: `.ipm-section-head__main` z eyebrow+H2, `.ipm-section-head__aside` z opisem; jedna kolumna < 900 px), `.ipm-btn` (+ `--primary` na `#0369a1`, `--outline`, `--outline-on-dark`; prostokąt, strzałka `.ipm-btn__arrow` przesuwa się 4 px na hover), `.ipm-link` (tekst z podkreśleniem 2 px `--ipm-sky`), `.ipm-tile` (blok zdjęcie + treść; `.ipm-tile__media` z `overflow:hidden`, `img` `object-fit:cover`, zoom 1.04 tylko w `@media (hover:hover) and (prefers-reduced-motion:no-preference)`), `.ipm-reveal` (stan początkowy tylko gdy `html.ipm-js`);
  - utilities wymagane przez JS: `[hidden]{display:none!important}`, `.hidden{display:none!important}`;
  - `reveal.js`: dodaje `ipm-js` do `<html>`, obserwuje `.ipm-reveal`, dodaje `is-visible`; nic nie robi przy `prefers-reduced-motion: reduce`.
- Consumes: nic.

- [ ] **Step 1: Test — rozszerz `check-refresh.mjs`** o asercje dla `index.html`: brak linków do `index-445a0a2a.css`, `card-system.css`, `header-typography.css`, `logo-lg.css`, `responsive-layout.css`, `conversion-ui.css`, `business-lines.css`; jest `<link rel="stylesheet" href="./assets/site.css?v=\d{8}">`; URL Google Fonts zawiera `family=Manrope` i nie zawiera `family=Inter`; `site.css` zawiera `:focus-visible`, `prefers-reduced-motion: reduce`, `[hidden]`, `.hidden`, `overflow-wrap`; każdy kolor hex w `site.css` należy do palety z Global Constraints.
- [ ] **Step 2: Run** `node scripts/check-refresh.mjs` → Expected: FAIL (brak `site.css`).
- [ ] **Step 3: Zaktualizuj `check-site.mjs`:** wymagania `card-system.css` (plik, link, wzorce `#dla-kogo`…, odwołania do `card-images`) zastąp: plik `assets/site.css` istnieje, `index.html` linkuje go (wzorzec jak wyżej), `site.css` zawiera `.ipm-section`, `:focus-visible`, `prefers-reduced-motion: reduce`. Listę `required` plików `card-images/*` zostaw na razie bez zmian (Task 11 ją wymieni). Wymóg linku `conversion-ui.css` zastąp wymogiem `site.css`.
- [ ] **Step 4: Napisz `assets/site.css`** (tokeny, reset, typografia: body 17 px/1.65 `--ipm-text`, H1 800 ok. `clamp(2.5rem, 5.6vw, 4.75rem)` ls −0.03em, H2 800 `clamp(2rem, 3.6vw, 3.4rem)` ls −0.025em, `overflow-wrap: anywhere` na h1–h3; focus `outline: 3px solid var(--ipm-sky); outline-offset: 3px`) i komponenty z Interfaces. Nagłówek: biały, 84 px, `position: sticky` lub `fixed` z kompensacją, logo 52 px, nawigacja 15 px/600, EN + LinkedIn jako kwadratowe przyciski z linią 1 px, CTA `.ipm-btn--primary`; menu mobilne < 1280 px jako panel pod nagłówkiem, pozycje 18 px z liniami. Stopka: granatowa (`--ipm-navy`), logo na białym prostokącie lub obok tekstu na białym pasie (logo się nie zmienia — dobierz tak, by było czytelne), linki `business-footer-links`. Baner cookies: biały panel, linia 1 px, radius 2 px, cień twardy `0 12px 32px -16px rgba(2,6,23,.35)`, przyciski `.ipm-btn`; przy widocznym banerze `#mobile-sticky-cta` ukryty lub przesunięty (klasa `has-cookie-banner` na `body` już ustawiana przez `home.js`).
- [ ] **Step 5: Przepisz w `index.html`** head (linki CSS/font), `<header>`, `#mobile-menu`, `<footer>`, `#cookie-banner`, `#mobile-sticky-cta` na nowe klasy — te same `id`, `data-*`, teksty i węzły `data-i18n`. Ikony menu zachowują `id` i klasę `hidden` na `#menu-icon-close`.
- [ ] **Step 6: Run** `npm run check` → Expected: wszystkie `passed`.
- [ ] **Step 7: Zrzuty.** Run: `bash scripts/screens.sh index.html $SCRATCH/t3` → Expected (obejrzyj PNG): nagłówek i stopka w nowym stylu, baner cookies widoczny i nieprzykryty na 390 px, brak poziomego przewijania. Sekcje środkowe mogą wyglądać surowo (zostaną przepisane).
- [ ] **Step 8: Test ręczny menu** (headless nie klika — sprawdź w przeglądarce lub przez `html_preview` z `<script>` klikającym `#mobile-menu-toggle`): otwiera się, Escape zamyka, ikony się przełączają.
- [ ] **Step 9: Commit.** `git commit -m "feat(site): fundament site.css, nagłówek, stopka, baner cookies, reveal.js"` (tylko pliki z listy Files)

---

### Task 4 [Sonnet]: Hero + pas 3 kroków + metryki

**Files:** Modify: `index.html` (blok `<!-- HERO -->` … `<!-- DLA KOGO -->`), `assets/site.css` (sekcja `/* Hero */`), `scripts/check-refresh.mjs`

**Interfaces:**
- Consumes: tokeny i komponenty z Task 3; zdjęcie `hero` z Task 2 (do czasu akceptacji: tymczasowo `assets/innova-hero.webp`, ta sama struktura `srcset`).
- Produces: `.ipm-hero`, `.ipm-hero__media`, `.ipm-hero__title`, `.ipm-hero__accent`, `.ipm-hero__lead`, `.ipm-hero__actions`, `.ipm-hero__trust`, `.ipm-stats`, `.ipm-steps-band`.

- [ ] **Step 1: Test — rozszerz `check-refresh.mjs`:** każdy `<img>` w `index.html` ma `alt`, `width`, `height`; pierwszy `<img>` w `<main>` ma `fetchpriority="high"` i nie ma `loading="lazy"`; każdy kolejny w `<main>` ma `loading="lazy"`; w head jest `<link rel="preload" as="image"` z `imagesrcset` wskazującym na zdjęcie hero; reguła `.ipm-hero` w `site.css` ma `background-color`.
- [ ] **Step 2: Run** `node scripts/check-refresh.mjs` → Expected: FAIL (brak preload/hero).
- [ ] **Step 3: Przepisz hero** wg makiety: `<section class="ipm-hero">` (bez `id`; pierwszy w `<main>`), `<picture>`/`<img srcset="…640w, …1280w, …1920w" sizes="100vw">` absolutnie pod treścią, nakładka `linear-gradient(90deg, rgba(2,6,23,.96) 0%, rgba(2,6,23,.86) 42%, rgba(12,35,64,.35) 100%), linear-gradient(0deg, rgba(2,6,23,.9) 0%, rgba(2,6,23,0) 45%)`, tło awaryjne `--ipm-navy`; eyebrow (`hero.eyebrow_1` + `hero.eyebrow_2` jako osobne spany), H1 (`hero.h1_1`, `hero.h1_2` w `--ipm-sky`, blokowo), lead, dwa przyciski (`data-cta-location="hero"` na głównym), `hero.trust1–3` jedną linią 14 px `#cbd5e1` z separatorami „·” (separator jako `::before`, nie tekst), metryki `metrics.s1–s4` w 4 kolumnach z liniami `rgba(255,255,255,.18)` (2×2 < 900 px). Pod hero `<div class="ipm-steps-band">`: biały pas, trzy kolumny z liniami, numer kroku `01–03` jako `::before` (counter, nie tekst), `hero.cardN_title` (13 px, 700, uppercase, `--ipm-blue`) i `hero.cardN_desc` (17 px, 700, `--ipm-ink`); pionowo < 768 px. Preload hero w head z `imagesrcset`/`imagesizes`.
- [ ] **Step 4: Run** `npm run check` → Expected: `passed`.
- [ ] **Step 5: Zrzuty 320/390/768/1440** → Expected: zgodne z makietą; przy 320 px H1 bez poziomego przewijania; tekst na zdjęciu czytelny. Dodatkowo zrzut z usuniętym tymczasowo `src` zdjęcia hero (lokalnie, bez commita) → granatowe tło, biały tekst czytelny.
- [ ] **Step 6: Commit.** `git commit -m "feat(home): hero na pełną szerokość, pas trzech kroków, metryki"`

---

### Task 5 [Sonnet]: Dla kogo + Usługi + bloki CTA

**Files:** Modify: `index.html` (sekcje `#dla-kogo`, `#uslugi`, trzy `<aside class="conversion-cta" …>`), `assets/site.css`

**Interfaces:** Consumes: Task 3 komponenty; zdjęcia `service-*` (Task 2; tymczasowo obecne `assets/card-images/service-*.webp`). Produces: `.ipm-problems` (wiersze), `.ipm-tiles` (siatka kafli), `.ipm-cta-band`.

- [ ] **Step 1: Dla kogo** — `.ipm-section--light`, `.ipm-section-head`; 4 problemy jako wiersze `.ipm-problems__row`: numer 01–04 jako counter (`::before`, 15 px 800 `--ipm-blue`), tekst problemu 26–30 px 700 `--ipm-ink`, linie `--ipm-line` między wierszami, na desktopie 2 kolumny wierszy; bez zdjęć. Pasek „Wybrane branże” jako jedna linia: etykieta + nazwy branż oddzielone separatorem z `::before`.
- [ ] **Step 2: Usługi** — `.ipm-section--light`; 4 kafle `.ipm-tile` wg makiety: zdjęcie 4:5 (`srcset` 480w/960w, `sizes="(min-width: 1100px) 25vw, (min-width: 640px) 50vw, 100vw"`), numer 01–04 na zdjęciu jako counter, tytuł 24 px 800, opis, lista 3 punktów z krótką kreską `--ipm-sky` (`::before`); siatka 4/2/1 kolumny (≥1100/≥640/<640).
- [ ] **Step 3: Bloki CTA** (`aside.conversion-cta` ×3, te same atrybuty i teksty) jako pełnoszerokościowy granatowy pas `.ipm-cta-band`: tytuł 28 px 800 biały, tekst `#cbd5e1`, przycisk `.ipm-btn--primary` po prawej (pod spodem < 768 px).
- [ ] **Step 4: Run** `npm run check` → Expected: `passed`. **Zrzuty** 390/1440 → Expected: wiersze i kafle wg opisu, brak miniatur-ikon.
- [ ] **Step 5: Commit.** `git commit -m "feat(home): sekcje Dla kogo i Usługi, pasy CTA"`

---

### Task 6 [Sonnet]: Jak działamy + Współpraca

**Files:** Modify: `index.html` (`#proces`, `#wspolpraca`), `assets/site.css`

**Interfaces:** Consumes: Task 3; zdjęcia `coop-b2b`, `coop-interim` (tymczasowo `assets/card-images/cooperation-*`). Produces: `.ipm-process`, `.ipm-split-panels`.

- [ ] **Step 1: Jak działamy** — `.ipm-section--navy`; nagłówek sekcji (eyebrow `--on-dark`, H2 biały, opis `#cbd5e1`); 4 kroki `process.st1–4` w poziomej osi ≥ 1024 px (4 kolumny, nad nimi linia 1 px `rgba(255,255,255,.18)` z kropką-znacznikiem nad każdym krokiem, duży numer 01–04 56 px 800 `--ipm-sky` — istniejący tekst numerów z bazy, nie counter), pionowo < 1024 px (linia po lewej); tytuł kroku 20 px 700 biały, tekst 16 px `#cbd5e1`. Wyróżniki `process.h1–h3` jako lista w jednej linii z kreską `::before`. Bez szkła i poświat.
- [ ] **Step 2: Współpraca** — `.ipm-section--light`; dwie formy (B2B, Interim) jako dwa duże panele `.ipm-split-panels__item`: zdjęcie 3:2 u góry, tytuł 30 px 800, tekst; panel „Jak pracujemy” jako siatka 2×N z liniami `--ipm-line`, numerowana counterem.
- [ ] **Step 3: Run** `npm run check` → `passed`. **Zrzuty** 390/1440 → oś procesu czytelna w obu układach.
- [ ] **Step 4: Commit.** `git commit -m "feat(home): Jak działamy jako oś kroków, Współpraca w dużych panelach"`

---

### Task 7 [Sonnet]: Wdrożenia (z podpisami liczb) + O mnie

**Files:** Modify: `index.html` (`#wdrozenia`, `#o-mnie`), `assets/site.css`, `assets/home.js` (6 kluczy EN), `scripts/check-refresh.mjs` (`ALLOWED_ADDED_TEXT`, `ALLOWED_NEW_I18N_KEYS`)

**Interfaces:** Consumes: Task 3; zdjęcia `case-support`, `case-saas`, `case-oze` (tymczasowo dowolne `assets/card-images/*`); portret `assets/krzysztof-fiedorowicz.webp`/`.png`. Produces: `.ipm-case` (+ `--featured`), `.ipm-case__stat`, `.ipm-about`.

- [ ] **Step 1: Test — w `check-refresh.mjs`** ustaw `ALLOWED_NEW_I18N_KEYS = ['cases.c1_stat_val','cases.c1_stat_lbl','cases.c2_stat_val','cases.c2_stat_lbl','cases.c3_stat_val','cases.c3_stat_lbl']` i `ALLOWED_ADDED_TEXT = ['+40%','satysfakcji klienta','3 mies.','do gotowego MVP','3 mln zł','finansowania na kluczowe projekty B+R']`; dodaj asercję: te klucze istnieją w `index.html` z dokładnie tymi tekstami PL i w EN w `home.js` z: `'+40%'`, `'customer satisfaction'`, `'3 months'`, `'to a ready MVP'`, `'PLN 3M'`, `'funding for key R&D projects'`.
- [ ] **Step 2: Run** → Expected: FAIL (brak kluczy).
- [ ] **Step 3: Wdrożenia** — `.ipm-section--mist`; case OZE (`cases.c3_*`) jako `.ipm-case--featured` na pełną szerokość (wg makiety: zdjęcie po lewej z nakładką i `cases.c3_stat_val` 110 px 800 + `cases.c3_stat_lbl`, po prawej tytuł, Przed/Po, zastrzeżenie `cases.c3_limit` 14 px `--ipm-muted`, cytat z linią nad nim); `cases.c1_*` i `cases.c2_*` jako dwa mniejsze `.ipm-case` obok siebie z tą samą strukturą (liczba 64 px). Zachowaj `cases.disclaimer`, `cases.before/after`, cytaty i autorów. Dopisz 6 kluczy EN do słownika w `home.js`.
- [ ] **Step 4: O mnie** — `.ipm-about`: split 1fr/1.1fr, portret `object-fit: cover; object-position: 50% 18%`, min-wysokość 640 px (na mobile portret 4:5 nad tekstem); panel `--ipm-navy-2`, eyebrow `--on-dark`, H2 `about.title`, akapity `about.p1–p3` `#cbd5e1`, link LinkedIn `.ipm-link` na ciemnym. Bez bloku „20+”.
- [ ] **Step 5: Run** `npm run check` → `passed`. **Zrzuty** 390/1440 → liczby czytelne na zdjęciach; portret nieprzycięty na twarzy.
- [ ] **Step 6: Commit.** `git commit -m "feat(home): wdrożenia z kluczową liczbą na zdjęciu, O mnie z portretem"`

---

### Task 8 [Sonnet]: FAQ + Know-how + Kontakt

**Files:** Modify: `index.html` (`#faq`, `#wiedza`, `#kontakt`), `assets/site.css`

**Interfaces:** Consumes: Task 3; zdjęcie `knowhow-photo`; `assets/card-images/diagnostyka-fazy-zero.webp` (bez zmian). Produces: `.ipm-faq`, `.ipm-resources`, `.ipm-contact`.

- [ ] **Step 1: FAQ** — `.ipm-section--light`; `<details>/<summary>` zachowane (9 pytań), pytanie 22 px 700, linie `--ipm-line`, znak +/− rysowany CSS (`::after`, obrót przy `[open]`), odpowiedź 17 px `--ipm-text` max 760 px; brak domyślnego markera (`summary::-webkit-details-marker`, `list-style:none`).
- [ ] **Step 2: Know-how** — 2 kafle `.ipm-tile`: kafel z okładką „Diagnostyka fazy zero” pokazuje plik w całości (`object-fit: contain`, maks. natywne 496 px szerokości, na panelu `--ipm-navy-2`), drugi kafel ze zdjęciem `knowhow-photo`; typ materiału jako eyebrow, tytuł 22 px 800, „Otwórz materiał na LinkedIn” jako `.ipm-link`. Linki i atrybuty bez zmian.
- [ ] **Step 3: Kontakt** — `.ipm-section--navy`; lewa kolumna: nagłówek, tekst, e-mail i telefon 22 px 700 białe (`mailto:`/`tel:` bez zmian); prawa: formularz `#contact-form` na białym panelu (padding 40 px), pola z linią 1 px `#94a3b8`, radius 2 px, etykiety 14 px 700, focus `--ipm-sky`, przycisk `.ipm-btn--primary` na pełną szerokość, `#form-status` bez zmian, zgoda `#rodo` czytelna.
- [ ] **Step 4: Run** `npm run check` → `passed`. **Zrzuty** 390/1440. **Test ręczny:** FAQ otwiera/zamyka się klawiaturą (Tab, Enter); formularz z pustymi polami pokazuje walidację przeglądarki (nie wysyłaj prawdziwego zgłoszenia).
- [ ] **Step 5: Commit.** `git commit -m "feat(home): FAQ, Know-how i kontakt w nowym stylu"`

---

### CHECKPOINT A (wątek główny): akceptacja strony głównej

- [ ] Zrzuty `index.html` 390 i 1440 (PL i EN — EN przez `localStorage.setItem('innovapm-lang','en')` w `_frame` lub ręcznie) pokazane właścicielowi przez `html_render`. Kryterium akceptacji nr 1 ze specu. Uwagi właściciela → poprawki w odpowiednim zadaniu 4–8 przed dalszą pracą.

---

### Task 9 [Sonnet]: `/cross-media/` PL i EN

**Files:** Modify: `cross-media/index.html`, `cross-media/en/index.html`, `assets/site.css` (sekcja `/* Cross-media */`), `scripts/check-refresh.mjs` (asercje linków CSS jak w Task 3 dla obu stron, ze ścieżkami `../assets/site.css` i `../../assets/site.css`)

**Interfaces:** Consumes: komponenty z Task 3 (nagłówek, stopka, przyciski, sekcje, FAQ z Task 8, formularz z Task 8). Produces: `.ipm-cm-*` (tylko jeśli komponent wspólny nie wystarcza).

- [ ] **Step 1: Test** — asercje w `check-refresh.mjs`: obie strony linkują `site.css`, nie linkują `cross-media.css`, `business-lines.css`, `header-typography.css`, `responsive-layout.css`, Inter. Run → FAIL.
- [ ] **Step 2: Przepisz klasy** sekcji `hero`, `brands-section`, `#kanaly`, `scenarios`, `#proces`, `#faq`, `#kontakt` (formularz `#brief`, `#brief-attachment`, `#campaign-goal`), `.site-header` (`.menu-toggle`, `#navigation`, `#language-toggle`), `.aligned-footer` na komponenty z `site.css`, w języku kierunku A (hero granatowy z dużym nagłówkiem — bez zdjęcia, chyba że w Task 2 dodano slot; logotypy marek ZPR na białych polach z linią 1 px, w szarości → kolor na hover tylko przy `hover:hover`). Nie dziel ani nie łącz węzłów tekstowych; nie zmieniaj `cross-media.js`, `language.js`, `translations.js`.
- [ ] **Step 3: Run** `npm run check` → Expected: `passed` (w tym `check-cross-media.mjs` i sprawdzenie kluczy `translations.js` z Task 1).
- [ ] **Step 4: Zrzuty** `cross-media/index.html` i `cross-media/en/index.html` 390/1440 → spójne ze stroną główną; menu mobilne i przełącznik języka działają (test ręczny).
- [ ] **Step 5: Commit.** `git commit -m "feat(cross-media): strony PL i EN w nowym języku wizualnym"`

---

### Task 10 [Hydrogen]: `404.html` i `/polityka-prywatnosci/`

**Files:** Modify: `404.html`, `polityka-prywatnosci/index.html`, `scripts/check-refresh.mjs`

**Interfaces:** Consumes: `site.css` (ścieżka `/assets/site.css?v=…`), nagłówek i stopka z Task 3 (markup skopiowany, linki absolutne `/#…`).

- [ ] **Step 1: Test** — asercje: obie strony linkują `/assets/site.css`, mają `family=Manrope`, nie mają Inter. Run → FAIL.
- [ ] **Step 2:** Zastąp inline `<style>` linkiem do `site.css` (+ najwyżej kilka reguł specyficznych w `site.css` pod `.ipm-doc`); nagłówek/stopka jak na stronie głównej; treść polityki jako `.ipm-doc` (max 760 px, H2 28 px 800, akapity 17 px/1.7). `404`: granatowa sekcja z dużym „404”, tekstem i przyciskami — te same teksty i linki. `polityka-prywatności/` (przekierowanie) bez zmian.
- [ ] **Step 3: Run** `npm run check` → `passed`. **Zrzuty** obu stron 390/1440.
- [ ] **Step 4: Commit.** `git commit -m "feat(pages): 404 i polityka prywatności w nowym stylu"`

---

### Task 11 [Hydrogen]: Sprzątanie

**Files:** Delete: arkusze niełądowane już przez żadną stronę (sprawdź `grep -rl` po `*.html`), `assets/card-images/*` nieużywane, `assets/innova-hero.*` jeśli nieużywane (sprawdź `og:image` — `innova-og.jpg` zostaje), `assets/index-cfc00eb1.js` tylko jeśli nic go nie ładuje; Modify: `scripts/check-site.mjs` (lista `required`: zamień `card-images/*` i `innova-hero.webp` na wybrane `assets/photos/*`; zachowaj `diagnostyka-fazy-zero.webp`, `krzysztof-fiedorowicz.webp`, `innova-og.jpg`), `docs/card-image-sources.md` (usuń wpisy usuniętych plików).

- [ ] **Step 1:** Run: `for f in assets/*.css assets/card-images/* assets/innova-hero.*; do grep -rqs "$(basename $f)" --include=*.html --include=*.js --include=*.css . || echo "UNUSED $f"; done` → lista kandydatów; usuń tylko z listy `UNUSED`.
- [ ] **Step 2: Run** `npm run check` → `passed`.
- [ ] **Step 3: Commit.** `git commit -m "chore(refresh): usunięcie nieużywanych arkuszy i zdjęć, aktualizacja walidacji"`

---

### Task 12 (wątek główny): Weryfikacja końcowa, przegląd, PR

- [ ] **Step 1:** `npm run check` → wszystkie `passed`.
- [ ] **Step 2:** `bash scripts/screens.sh` dla 5 stron → obejrzyj 320/390/768/1440: brak poziomego przewijania, brak anty-wzorców, spójność.
- [ ] **Step 3: Test ręczny w przeglądarce** (lokalny serwer): PL→EN→PL na stronie głównej (w tym podpisy wdrożeń), menu mobilne, FAQ klawiaturą, baner cookies (Akceptuję / Tylko niezbędne), formularze bez wysyłki, `prefers-reduced-motion` (DevTools) — treść widoczna, brak animacji; JS wyłączony — treść widoczna.
- [ ] **Step 4: Kontrast** — sprawdź pary: biały na `#0369a1`, `#cbd5e1` na `#020617`/`#0c2340`, `#475569` na `#ffffff`/`#f1f5f9`, tekst na zdjęciach z nakładką (≥ 4.5:1).
- [ ] **Step 5: Przegląd całego brancha** — świeży recenzent (najmocniejszy model) z `superpowers:requesting-code-review` na diff `main...design/visual-refresh`; poprawki.
- [ ] **Step 6: PR** do `main` przez `pull_request_create` ze zrzutami przed/po; merge dopiero po akceptacji właściciela.
