# Checklista „Gotowość procesu pod agenta AI” — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Osadzić interaktywną checklistę jako sekcję `#checklista-agent-ai` strony głównej innova.pm, z linkiem do udostępniania `https://innova.pm/know-how/checklista-agent-ai/`.

**Architecture:** Logika checklisty w `assets/checklist.js` (czysty rdzeń `InnovaChecklistCore` + warstwa UI uruchamiana tylko w przeglądarce), style w `assets/checklist.css` z prefiksem `ipm-ckl-`. Statyczna strona na GitHub Pages: adres ze ścieżką to mały plik HTML, który przekierowuje na `/#checklista-agent-ai` z zachowaniem query string.

**Tech Stack:** statyczny HTML/CSS/vanilla JS (bez frameworka, bez zależności), testy: skrypty Node 20 `scripts/check-*.mjs` uruchamiane przez `npm run check` (wzorzec: tablica `errors`, `process.exit(1)` przy błędach).

**Spec:** `docs/superpowers/specs/2026-12-19-checklista-agent-ai-design.md`. Źródło formularza (logika, teksty, dane PILLARS): `docs/superpowers/specs/2026-12-19-checklista-agent-ai-zrodlo.html`.

## Global Constraints

- Gałąź `design/visual-refresh`; bez push, PR i merge.
- Teksty checklisty 1:1 ze źródła (tytuły, opisy 16 punktów, werdykty, pigułki); jedyna zmiana treści: źródło w podsumowaniu = `innova.pm/know-how/checklista-agent-ai/`.
- Punkty STOP: 6, 9, 12. Progi: 0 → idle; 1–7 → stop; ≥8 z brakującym STOP → stop; 8–13 → warn; 14–16 → go.
- Klucz `localStorage`: `innovapm_agent_ai_checklist_v1`.
- Każda klasa, id i zmienna CSS checklisty ma prefiks `ipm-ckl-`; checklista nie definiuje `.ipm-header`, `.ipm-btn`, `.ipm-eyebrow` ani `--ipm-*` bez prefiksu `--ipm-ckl-`. Przyciski używają istniejących `.ipm-btn ipm-btn--primary|--outline`.
- Wygląd: tokeny `assets/site.css` (Manrope, `--ipm-navy`, `--ipm-blue`, `--ipm-line`, `--ipm-radius: 2px`). Kolory stanów (zielony/bursztyn/czerwony) tylko jako zmienne `--ipm-ckl-go|warn|stop` (+ `-bg`) zdefiniowane raz w `checklist.css`.
- Nazwa ocenianego procesu nigdy nie trafia do analityki ani przez `innerHTML`.
- Wersja tylko PL; brak `data-i18n` wewnątrz sekcji checklisty poza notką EN.
- Pliki przekierowań: `noindex,follow`, `canonical` = `https://innova.pm/`, bez GA, nie w `sitemap.xml`.
- Cache-busting: `?v=20261219` dla nowych/zmienionych assetów.

## Review Focus

1. `localStorage` zablokowany (Safari prywatne, wyłączone cookies) — checklista działa w pamięci, bez wyjątku w konsoli. Test: Task 1 `parseState(null)` + Task 2 krok ręczny.
2. Uszkodzony/stary zapis w `localStorage` (zły JSON, nieznane id, duplikaty, `processName` nie-string) — stan czysty, bez crasha. Test: Task 1 `parseState` przypadki.
3. Link z UTM (`/know-how/checklista-agent-ai/?utm_source=linkedin`) — UTM przechodzi na stronę główną przed `#checklista-agent-ai`. Test: Task 4.
4. Po druku przyciskiem następny zwykły druk (Ctrl+P) drukuje całą stronę — klasa druku zdejmowana na `afterprint`. Test: Task 3 statyczna asercja + krok ręczny.
5. Nazwa procesu z `<`, `&`, `"` — pokazana dosłownie w podsumowaniu i wydruku, nic się nie wstrzykuje. Test: Task 1 `buildSummary` z `<b>&"`.

---

### Task 1: Rdzeń logiki checklisty + test

**Files:**
- Create: `assets/checklist.js`
- Create: `scripts/check-checklist.mjs`
- Modify: `package.json` (dopisać `&& node scripts/check-checklist.mjs` na końcu `scripts.check`)

**Interfaces:**
- Produces (w `assets/checklist.js`, IIFE `(function (root) { … })(typeof window !== 'undefined' ? window : globalThis)`; rdzeń przypisany do `root.InnovaChecklistCore`, a gdy `typeof document === 'undefined'` skrypt kończy po przypisaniu):
  - `PILLARS: Array<{id: 'p1'|'p2'|'p3'|'p4', title: string, items: Array<{id: number, title: string, desc: string, blocker: boolean}>}>` — skopiowane dosłownie ze źródła.
  - `STORAGE_KEY = 'innovapm_agent_ai_checklist_v1'`
  - `TOTAL = 16`
  - `parseState(raw: string | null) -> {processName: string, checkedIds: number[]}` — zły JSON/kształt → `{processName: '', checkedIds: []}`; odfiltrowuje nieznane id i duplikaty; `processName` tylko gdy string.
  - `evaluate(checkedIds: number[]) -> {score, missingBlockers: Item[], tone: 'idle'|'stop'|'warn'|'go', pill, heading, text}` — progi i teksty 1:1 z `getEvaluation()` źródła.
  - `buildSummary({processName: string, checkedIds: number[], dateLabel: string}) -> string` — linie jak `buildPlainTextSummary()` źródła, ostatnia linia `Źródło: innova.pm/know-how/checklista-agent-ai/`.
  - `formatDate(date: Date) -> string` — `Intl.DateTimeFormat('pl-PL', {day:'2-digit', month:'2-digit', year:'numeric'})`.

- [ ] **Step 1: Napisz test `scripts/check-checklist.mjs`**

Ładuje `assets/checklist.js` przez `vm.runInNewContext(src, ctx)` z `ctx = {}` (brak `window`/`document`), bierze `ctx.InnovaChecklistCore`. Asercje (każda porażka → `errors.push`):

```js
const C = ctx.InnovaChecklistCore;
eq(C.TOTAL, 16);
eq(C.PILLARS.flatMap(p => p.items).filter(i => i.blocker).map(i => i.id).join(), '6,9,12');
eq(C.evaluate([]).tone, 'idle');
eq(C.evaluate([1,2,3,4,5,6,7]).tone, 'stop');
eq(C.evaluate([1,2,3,4,5,6,7]).pill, 'STOP — za wcześnie na pilotaż');
eq(C.evaluate([1,2,3,4,5,7,8,10]).pill, 'STOP — brak warunku krytycznego'); // 8 pkt, brak 6,9,12
eq(C.evaluate([1,2,3,4,5,7,8,10]).missingBlockers.map(b => b.id).join(), '6,9,12');
eq(C.evaluate([1,2,3,4,5,6,9,12]).tone, 'warn');
eq(C.evaluate([1,2,3,4,5,6,7,8,9,10,11,12,13]).tone, 'warn');
eq(C.evaluate([1,2,3,4,5,6,7,8,9,10,11,12,13,14]).tone, 'go');
eq(JSON.stringify(C.parseState(null)), '{"processName":"","checkedIds":[]}');
eq(JSON.stringify(C.parseState('{zly')), '{"processName":"","checkedIds":[]}');
eq(JSON.stringify(C.parseState('{"processName":5,"checkedIds":[3,3,99,"4",6]}')), '{"processName":"","checkedIds":[3,6]}');
eq(JSON.stringify(C.parseState('{"processName":"Serwis","checkedIds":[1]}')), '{"processName":"Serwis","checkedIds":[1]}');
const s = C.buildSummary({ processName: '<b>&"', checkedIds: [], dateLabel: '19.12.2026' });
ok(s.includes('Oceniany proces: <b>&"'));
ok(s.includes('Data oceny: 19.12.2026'));
ok(s.includes('- [STOP] Punkt 6: Właściciel biznesowy odpowiedzialny za wynik'));
ok(s.trim().endsWith('Źródło: innova.pm/know-how/checklista-agent-ai/'));
ok(C.buildSummary({ processName: '', checkedIds: [], dateLabel: 'x' }).includes('Oceniany proces: (nie podano)'));
eq(C.formatDate(new Date(2026, 11, 19)), '19.12.2026');
```

Na końcu: `if (errors.length) { console.error(errors.join('\n')); process.exit(1); } console.log('Checklist check passed.');`

- [ ] **Step 2: Uruchom — ma nie przejść**

Run: `node scripts/check-checklist.mjs`
Expected: FAIL (`ENOENT … assets/checklist.js`).

- [ ] **Step 3: Zaimplementuj rdzeń w `assets/checklist.js`** (tylko interfejs z bloku Interfaces; warstwa UI w Task 2). `'use strict'`, składnia ES2017, bez modułów.

- [ ] **Step 4: Uruchom — ma przejść**

Run: `node scripts/check-checklist.mjs && npm run check`
Expected: `Checklist check passed.` i cały `npm run check` zielony.

- [ ] **Step 5: Commit**

```bash
git add -- assets/checklist.js scripts/check-checklist.mjs package.json
git commit -m "feat(checklista): rdzeń logiki checklisty AI z testem" -- assets/checklist.js scripts/check-checklist.mjs package.json
```

---

### Task 2: Sekcja na stronie głównej — markup, style, render, zapis stanu

**Files:**
- Modify: `index.html` (sekcja po `</section>` Know-how, przed `<!-- KONTAKT -->`; linki do CSS/JS w `<head>`)
- Create: `assets/checklist.css`
- Modify: `assets/checklist.js` (warstwa UI)
- Modify: `scripts/check-checklist.mjs` (asercje statyczne)
- Modify: `scripts/check-refresh.mjs` (wyłączenie sekcji z blokady treści)
- Modify: `scripts/check-site.mjs` (`required` += `assets/checklist.js`, `assets/checklist.css`)

**Interfaces:**
- Consumes: `InnovaChecklistCore` z Task 1.
- Produces (DOM, na którym oprą się Task 3 i 5):
  - `<section id="checklista-agent-ai" class="ipm-section ipm-section--mist ipm-ckl" aria-labelledby="ipm-ckl-title">` … `</section><!-- /checklista-agent-ai -->` (znacznik końca obowiązkowy, wewnątrz brak zagnieżdżonych `<section>` — filary i podsumowanie jako `<div>`).
  - id: `ipm-ckl-title` (h2), `ipm-ckl-process`, `ipm-ckl-date`, `ipm-ckl-score-top`, `ipm-ckl-pill-top`, `ipm-ckl-progress`, `ipm-ckl-pillars`, `ipm-ckl-score-bottom`, `ipm-ckl-pill-bottom`, `ipm-ckl-verdict`, `ipm-ckl-verdict-heading`, `ipm-ckl-verdict-text`, `ipm-ckl-blockers`, `ipm-ckl-blockers-list`, `ipm-ckl-print`, `ipm-ckl-copy`, `ipm-ckl-reset`, `ipm-ckl-cta`, `ipm-ckl-en-note`.
  - Checkboxy: `input.ipm-ckl-checkbox#ipm-ckl-cb-{id}` z `data-id`.
  - W `<head>`: `<link rel="stylesheet" href="./assets/checklist.css?v=20261219">` po `site.css`; `<script src="./assets/checklist.js?v=20261219" defer></script>` po `reveal.js`.

- [ ] **Step 1: Dopisz asercje do `scripts/check-checklist.mjs`**

```js
const html = read('index.html');
ok(/<section id="checklista-agent-ai"[^>]*class="[^"]*ipm-ckl/.test(html));
ok(html.includes('<!-- /checklista-agent-ai -->'));
ok(html.indexOf('id="checklista-agent-ai"') > html.indexOf('ipm-resources'));
ok(html.indexOf('id="checklista-agent-ai"') < html.indexOf('<!-- KONTAKT -->'));
ok(html.includes('./assets/checklist.css?v=20261219') && html.includes('<script src="./assets/checklist.js?v=20261219" defer></script>'));
const section = html.slice(html.indexOf('id="checklista-agent-ai"'), html.indexOf('<!-- /checklista-agent-ai -->'));
ok(!/<section\b/.test(section));
ok((section.match(/data-i18n="/g) || []).length === 1); // tylko notka EN
const css = read('assets/checklist.css').replace(/\/\*[\s\S]*?\*\//g, '');
// każdy selektor klasowy/id w checklist.css ma prefiks ipm-ckl / is- lub jest na liście elementów strony ukrywanych przy druku
const FOREIGN_OK = new Set(['checklista-agent-ai', 'top', 'cookie-banner', 'mobile-sticky-cta', 'media-business-entry']);
for (const m of css.matchAll(/[.#]([a-zA-Z][\w-]*)/g)) ok(/^(ipm-ckl|is-)/.test(m[1]) || FOREIGN_OK.has(m[1]) || /^[0-9a-f]{3,8}$/i.test(m[1]), `selector ${m[0]}`);
for (const m of css.matchAll(/--([\w-]+)\s*:/g)) ok(m[1].startsWith('ipm-ckl-'), `var --${m[1]}`);
ok(/scroll-margin-top/.test(css));
ok(/position:\s*sticky/.test(css) && css.includes('var(--ipm-header-h)'));
```

(Dopuszczalne klasy stanu `is-checked`, `is-stop`, `is-warn`, `is-go`, `is-idle`, `is-visible` — tylko w złożeniu z klasą `ipm-ckl-…`.)

- [ ] **Step 2: Uruchom — ma nie przejść**

Run: `node scripts/check-checklist.mjs`
Expected: FAIL na asercjach sekcji.

- [ ] **Step 3: Dodaj markup sekcji w `index.html`**

Układ: `ipm-container` → `ipm-section-head ipm-reveal` (eyebrow „Know-how · Checklista wdrożeniowa”, h2 `#ipm-ckl-title` = tytuł ze źródła, aside = lead ze źródła) → notka EN `<p id="ipm-ckl-en-note" class="ipm-ckl__en-note" data-i18n="ckl.en_note">Narzędzie dostępne w języku polskim.</p>` → pole procesu + data → pasek sticky wyniku → `#ipm-ckl-pillars` (pusty) → podsumowanie (wynik, werdykt, blokery, przyciski `.ipm-btn ipm-btn--primary` Drukuj, `.ipm-btn ipm-btn--outline` Kopiuj i Wyczyść) → pas CTA z `<a id="ipm-ckl-cta" href="#kontakt" class="ipm-btn ipm-btn--primary cta-primary" data-cta-location="checklist">Umów bezpłatną konsultację 30 min →</a>` → `<p class="ipm-ckl__print-footer">` ze stopką druku ze źródła. Teksty statyczne 1:1 ze źródła.

- [ ] **Step 4: Napisz `assets/checklist.css`**

Przeniesienie stylów źródła na tokeny strony, prefiks `ipm-ckl-`. Pasek wyniku: `position: sticky; top: var(--ipm-header-h); z-index` poniżej nagłówka strony. `#checklista-agent-ai { scroll-margin-top: calc(var(--ipm-header-h) + 8px); }`. `html:not([lang="en"]) .ipm-ckl__en-note { display: none; }`. Mobile ≤640px: jedna kolumna, przyciski na całą szerokość. Bez `@media print` (Task 3).

- [ ] **Step 5: Warstwa UI w `assets/checklist.js`**

Po `DOMContentLoaded`, tylko jeśli istnieje `#checklista-agent-ai`: stan z `parseState(localStorage.getItem(STORAGE_KEY))` w `try/catch` (błąd → stan pusty), zapis w `try/catch`. `renderPillars()` buduje filary z `PILLARS` (licznik `ipm-ckl-count-{pillarId}`, tag „Warunek STOP”, klasy `is-checked` / `is-blocker-unchecked`). `updateSummary()` z `evaluate()` aktualizuje oba wyniki, pigułki (`ipm-ckl-pill is-{tone}`), pasek postępu, werdykt, listę blokerów (widoczną gdy `score > 0 && missingBlockers.length`). Pole procesu: `value` / `textContent`, nigdy `innerHTML`. Data: `formatDate(new Date())`.

- [ ] **Step 6: Wyłącz sekcję z blokady treści w `scripts/check-refresh.mjs`**

Zaraz po `readFileSync` dla `index.html` (przed `pageHtmlCache.set` i `extractPageData`): `html = html.replace(/<section id="checklista-agent-ai"[\s\S]*?<!-- \/checklista-agent-ai -->/, '')` — `html` zmień na `let`. Dzięki temu licznik `data-i18n` i słowa liczą się bez sekcji. **Nie** dodawaj `ckl.en_note` do `ALLOWED_NEW_I18N_KEYS` (klucz jest wycięty razem z sekcją; wpis wywołałby błąd „missing or empty”). Dopisz do `scripts/check-site.mjs` `required` oba nowe pliki.

- [ ] **Step 7: Uruchom testy**

Run: `npm run check`
Przed uruchomieniem dodaj `'ckl.en_note': 'This tool is available in Polish.'` do słownika EN w `assets/home.js` (przełącznik języka podmienia tekst notki). Expected: wszystko zielone.

- [ ] **Step 8: Sprawdzenie ręczne** (`python3 -m http.server 8080` w katalogu repo, http://localhost:8080/#checklista-agent-ai)

Oczekiwane: tytuł sekcji widoczny pod nagłówkiem (nie schowany), zaznaczenia przeliczają wynik, odświeżenie zachowuje zaznaczenia, w oknie prywatnym Safari / z zablokowanym storage brak błędu w konsoli, pasek wyniku przykleja się pod nagłówkiem, nagłówek i przyciski reszty strony wyglądają jak przed zmianą.

- [ ] **Step 9: Commit**

```bash
P="index.html assets/checklist.css assets/checklist.js assets/home.js scripts/check-checklist.mjs scripts/check-refresh.mjs scripts/check-site.mjs"
git add -- $P && git commit -m "feat(checklista): sekcja checklisty AI na stronie głównej" -- $P
```

---

### Task 3: Akcje — druk, kopiowanie, reset, CTA, analityka

**Files:**
- Modify: `assets/checklist.js`, `assets/checklist.css`, `scripts/check-checklist.mjs`

**Interfaces:**
- Consumes: id przycisków z Task 2, `buildSummary`, `evaluate`, `window.innovaTrack(eventName, params)` z `assets/analytics.js` (sam sprawdza produkcję; zgodę obsługuje Consent Mode).
- Produces: klasa `body.ipm-ckl-printing` na czas druku.

- [ ] **Step 1: Dopisz asercje statyczne do `scripts/check-checklist.mjs`**

```js
const js = read('assets/checklist.js');
ok(js.includes("classList.add('ipm-ckl-printing')") && /afterprint/.test(js) && js.includes("classList.remove('ipm-ckl-printing')"));
for (const ev of ['checklist_start', 'checklist_print', 'checklist_copy', 'checklist_reset']) ok(js.includes(`'${ev}'`), ev);
ok(!/processName[^;\n]*innovaTrack|innovaTrack[^;\n]*processName/.test(js));
ok(/body\.ipm-ckl-printing/.test(css) && /@media print/.test(css));
ok(js.includes("'Transformacja cyfrowa i AI'"));
```

- [ ] **Step 2: Uruchom — ma nie przejść.** Run: `node scripts/check-checklist.mjs` → FAIL.

- [ ] **Step 3: Zaimplementuj akcje**

- Drukuj: `document.body.classList.add('ipm-ckl-printing'); window.print();` + `window.addEventListener('afterprint', …remove)`. `@media print` z klasą `body.ipm-ckl-printing`: `display: none` dla `#top > header`, `#top > footer`, `#top > aside`, `#mobile-sticky-cta`, `#cookie-banner`, `#media-business-entry` i `main > :not(#checklista-agent-ai)` (tylko te obce id — lista `FOREIGN_OK` w teście), w sekcji ukryj pasek sticky, przyciski, CTA, notkę EN; pokaż `.ipm-ckl__print-footer`; style druku punktów ze źródła. Bez klasy druk strony bez zmian (stopka druku checklisty ukryta).
- Kopiuj: `navigator.clipboard.writeText(buildSummary({processName, checkedIds, dateLabel: formatDate(new Date())}))`, fallback `textarea` + `execCommand('copy')`; etykieta „Skopiowano podsumowanie ✓” na 2200 ms.
- Wyczyść: czyści stan i pole, zapisuje, renderuje ponownie.
- CTA `#ipm-ckl-cta` (klik): jeśli `#challenge` ma pustą wartość, ustaw `'Transformacja cyfrowa i AI'`. Zdarzenie `cta_click` wysyła istniejący `analytics.js` (dzięki `data-cta-location="checklist"`) — nie dubluj.
- Analityka przez `typeof window.innovaTrack === 'function' && window.innovaTrack(name, params)`: `checklist_start` przy pierwszym zaznaczeniu w sesji (flaga w pamięci), `checklist_print`, `checklist_copy`, `checklist_reset`; parametry `{score, stop_missing}` z `evaluate()`. Nic więcej.

- [ ] **Step 4: Uruchom testy.** Run: `npm run check` → zielono.

- [ ] **Step 5: Sprawdzenie ręczne** (localhost): podgląd wydruku przyciskiem = tylko checklista ze stopką kontaktową; potem Ctrl+P = cała strona; „Kopiuj” wkleja tekst z linią źródła; klik CTA przewija do formularza z wybranym priorytetem AI (a wcześniej wybrany inny priorytet zostaje).

- [ ] **Step 6: Commit**

```bash
P="assets/checklist.js assets/checklist.css scripts/check-checklist.mjs"
git add -- $P && git commit -m "feat(checklista): druk, kopiowanie, reset, CTA i zdarzenia GA4" -- $P
```

---

### Task 4: Know-how — kotwica `#know-how`, pasek-zapowiedź, przekierowania

**Files:**
- Modify: `index.html`, `assets/home.js`, `scripts/check-refresh.mjs`, `scripts/check-checklist.mjs`, `sitemap.xml`
- Create: `know-how/index.html`, `know-how/checklista-agent-ai/index.html`

**Interfaces:**
- Consumes: `#checklista-agent-ai` z Task 2.
- Produces: kotwice `#know-how` (sekcja) i `#wiedza` (pusty `<span id="wiedza" aria-hidden="true"></span>` jako pierwsze dziecko sekcji); klucze i18n `ckl.teaser_eyebrow`, `ckl.teaser_title`, `ckl.teaser_btn`.

- [ ] **Step 1: Dopisz asercje do `scripts/check-checklist.mjs`**

```js
ok(html.includes('<section id="know-how"') && html.includes('<span id="wiedza" aria-hidden="true"></span>'));
ok(!html.includes('href="#wiedza"') && (html.match(/href="#know-how"/g) || []).length >= 2);
ok(/href="#checklista-agent-ai"[^>]*data-cta-location="knowhow_teaser"/.test(html) || /data-cta-location="knowhow_teaser"[^>]*href="#checklista-agent-ai"/.test(html));
function runRedirect(file, search) {
  const page = read(file);
  const script = page.match(/<script>([\s\S]*?)<\/script>/)[1];
  let target = null;
  vm.runInNewContext(script, { location: { search, replace: (u) => { target = u; } } });
  return { page, target };
}
const r1 = runRedirect('know-how/checklista-agent-ai/index.html', '?utm_source=linkedin&utm_medium=social');
eq(r1.target, '/?utm_source=linkedin&utm_medium=social#checklista-agent-ai');
eq(runRedirect('know-how/checklista-agent-ai/index.html', '').target, '/#checklista-agent-ai');
eq(runRedirect('know-how/index.html', '?a=1').target, '/?a=1#know-how');
for (const f of ['know-how/index.html', 'know-how/checklista-agent-ai/index.html']) {
  const p = read(f);
  ok(p.includes('<meta name="robots" content="noindex,follow">'), f);
  ok(p.includes('<link rel="canonical" href="https://innova.pm/">'), f);
  ok(/http-equiv="refresh" content="0; url=\/#/.test(p), f);
  ok(!p.includes('googletagmanager'), f);
}
ok(r1.page.includes('<meta property="og:title" content="Czy proces w Twojej firmie jest gotowy na agenta AI? | InnovaPM">'));
ok(r1.page.includes('<meta property="og:image" content="https://innova.pm/assets/innova-og.jpg">'));
ok(!read('sitemap.xml').includes('know-how'));
```

- [ ] **Step 2: Uruchom — ma nie przejść.** Run: `node scripts/check-checklist.mjs` → FAIL.

- [ ] **Step 3: Kotwica i nawigacja w `index.html`**: `id="wiedza"` → `id="know-how"` na sekcji, dodaj `<span id="wiedza" aria-hidden="true"></span>`, oba linki nawigacji `href="#know-how"`.

- [ ] **Step 4: Pasek-zapowiedź** w Know-how, między `.ipm-resources__grid` a `.ipm-resources__more`: `<a href="#checklista-agent-ai" class="ipm-ckl-teaser ipm-reveal" data-cta-location="knowhow_teaser">` z eyebrow `data-i18n="ckl.teaser_eyebrow"` „Interaktywne narzędzie”, tytułem `data-i18n="ckl.teaser_title"` „Checklista: czy proces w Twojej firmie jest gotowy na agenta AI?” i etykietą `data-i18n="ckl.teaser_btn"` „Sprawdź w 10 minut →”. Elementy z `data-i18n` bez dzieci (wymóg `check-refresh`). Styl w `assets/checklist.css` (pełna szerokość, granatowy akcent jak `ipm-cta-band`, ostre rogi). EN w `assets/home.js`: `'ckl.teaser_eyebrow': 'Interactive tool'`, `'ckl.teaser_title': 'Checklist: is your process ready for an AI agent? (PL)'`, `'ckl.teaser_btn': 'Check in 10 minutes →'`.

- [ ] **Step 5: `scripts/check-refresh.mjs`**: do `ALLOWED_NEW_I18N_KEYS` dodaj trzy klucze teasera, do `ALLOWED_ADDED_TEXT` — trzy polskie teksty teasera. Jeśli test identyfikatorów zgłosi brak `wiedza` — span go zapewnia.

- [ ] **Step 6: Pliki przekierowań**

`know-how/checklista-agent-ai/index.html`: `<!doctype html>`, `lang="pl"`, charset, viewport, CSP meta jak w `polityka-prywatnosci/index.html`, `<title>` i `og:title`/`twitter:title` = „Czy proces w Twojej firmie jest gotowy na agenta AI? | InnovaPM”, `description`/`og:description` = „Interaktywna checklista InnovaPM: 16 kryteriów i 3 warunki STOP. Sprawdź w 10 minut, czy proces jest gotowy na pilotaż agenta AI.”, `og:url` = `https://innova.pm/know-how/checklista-agent-ai/`, `og:image` (+ width 1200, height 630) i `twitter:card summary_large_image`, robots, canonical, `<meta http-equiv="refresh" content="0; url=/#checklista-agent-ai">`, `<script>location.replace('/' + location.search + '#checklista-agent-ai');</script>`, w `<body>` link „Przejdź do checklisty”.
`know-how/index.html`: to samo minimum z celem `#know-how`, tytuł „Know-how | InnovaPM”, bez OG checklisty.

- [ ] **Step 7: `sitemap.xml`**: `lastmod` strony głównej → `2026-12-19`.

- [ ] **Step 8: Uruchom testy.** Run: `npm run check` → zielono.

- [ ] **Step 9: Sprawdzenie ręczne** (localhost): http://localhost:8080/know-how/checklista-agent-ai/?utm_source=test → adres `/?utm_source=test#checklista-agent-ai`, widok na sekcji; `/know-how/` → sekcja Know-how; menu „Know-how” desktop i mobile przewija do sekcji; `/#wiedza` nadal trafia do Know-how; EN: teaser po angielsku, notka EN widoczna nad checklistą.

- [ ] **Step 10: Commit**

```bash
P="index.html assets/home.js assets/checklist.css scripts/check-refresh.mjs scripts/check-checklist.mjs sitemap.xml know-how/index.html know-how/checklista-agent-ai/index.html"
git add -- $P && git commit -m "feat(checklista): kotwica know-how, zapowiedź i link /know-how/checklista-agent-ai/" -- $P
```

---

### Task 5: Weryfikacja końcowa i porządki

**Files:**
- Modify: `index.html` (wersje `?v=` jeśli zmieniono `site.css`/`home.js`), `STATUS.md` (lokalnie, w `.gitignore`)
- Create: `_wyniki/2026-12-19_checklista-agent-ai-zrzuty/` (zrzuty)

- [ ] **Step 1:** `npm run check` → wszystko zielone.
- [ ] **Step 2:** Zrzuty `scripts/screens.sh` (lub przeglądarka) dla 390 px i 1440 px: Know-how z zapowiedzią, checklista pusta, checklista ze stanem STOP / WARUNKOWO / GO, podgląd wydruku. Zapis do `_wyniki/2026-12-19_checklista-agent-ai-zrzuty/`.
- [ ] **Step 3:** Przejrzyj zrzuty pod kątem: brak kolizji stylów z resztą strony, czytelność kolorów stanów (kontrast tekstu ≥ 4.5:1), pasek sticky nie zasłania treści na mobile.
- [ ] **Step 4:** `STATUS.md`: przenieś pozycję do „Zrobione”, wpis w historii.
- [ ] **Step 5: Commit** zrzutów (jeśli `_wyniki/` nie jest ignorowany) — bez push.
