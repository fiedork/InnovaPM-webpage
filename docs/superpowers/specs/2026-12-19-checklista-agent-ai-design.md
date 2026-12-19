# Checklista „Gotowość procesu pod agenta AI” — projekt osadzenia

Data: 2026-12-19 · Gałąź: `design/visual-refresh` (bez PR/merge) · Rozmiar: mała zmiana

Źródło formularza: [`2026-12-19-checklista-agent-ai-zrodlo.html`](2026-12-19-checklista-agent-ai-zrodlo.html) (kopia załącznika od właściciela).

## Cel i po co

Interaktywna checklista (16 kryteriów, 3 warunki STOP, wynik, werdykt, PDF, kopiowanie podsumowania) jako lead magnet w Know-how: odwiedzający ocenia jeden proces, widzi blokery i klika „Umów bezpłatną konsultację”. Właściciel chce wysyłać ją jednym linkiem: `innova.pm/know-how/checklista-agent-ai/`.

## Decyzje właściciela

- Wersja tylko PL (EN później, jeśli w ogóle).
- Adres do udostępniania: `https://innova.pm/know-how/checklista-agent-ai/`.
- Checklista jest **sekcją strony głównej**, nie osobną stroną.
- Wariant A (poniżej).

## Podejścia

Ograniczenie: hosting to GitHub Pages — brak przekierowań i rewrite po stronie serwera, `_headers` ignorowany. Adres ze ścieżką działa tylko, gdy pod nim leży plik.

- **A. Sekcja na stronie głównej + plik przekierowujący pod ścieżką — WYBRANE.** Najprostsze, bez kroku budowania, własny podgląd linku (OG) w pliku przekierowania. Minus: po wejściu w pasku widać `innova.pm/#checklista-agent-ai`.
- B. Jak A + `history.replaceState` na ładną ścieżkę. Odrzucone: względne ścieżki `./assets/...` na stronie głównej psułyby się przy doładowaniu obrazów lazy.
- C. Kopia strony głównej pod ścieżką. Odrzucone: dwie kopie do utrzymania, duplikat treści.
- (Trik z `404.html` odrzucony: kod 404 — brak podglądu linku na LinkedIn, Google ignoruje.)

## Projekt

### 1. Sekcja na stronie głównej
- Nowa `<section id="checklista-agent-ai">` bezpośrednio po sekcji Know-how, przed Kontaktem. Tło `ipm-section--mist` (przeplot: Know-how jasne, Kontakt granatowy).
- Nagłówek sekcji w stylu strony (`ipm-section-head`, eyebrow „Know-how · Checklista”), lead z oryginału, pole „Oceniany proces”, data oceny.
- Logika 1:1 z oryginału: 4 filary × 4 punkty, punkty 6, 9, 12 = STOP, progi werdyktu, zapis w `localStorage` (klucz `innovapm_agent_ai_checklist_v1`), reset, kopiowanie, druk.
- Pasek wyniku sticky pod nagłówkiem strony: `top: var(--ipm-header-h)`.
- Sekcja ma `scroll-margin-top` równy wysokości nagłówka, żeby wejście z `#checklista-agent-ai` nie chowało tytułu pod nagłówkiem.

### 2. Wygląd i kod
- Checklista przechodzi na tokeny strony (Manrope, `--ipm-navy`, `--ipm-blue`, `--ipm-radius: 2px`, linie `--ipm-line`). Kolory stanów (zielony / bursztyn / czerwony) zostają, dopasowane do palety.
- **Obowiązkowa zmiana nazw**: oryginał używa tych samych nazw co strona (`.ipm-header`, `.ipm-btn`, `.ipm-eyebrow`, zmienne `--ipm-*` z innymi wartościami). Wszystkie klasy, id i zmienne checklisty dostają prefiks `ipm-ckl-`; przyciski korzystają z istniejących `.ipm-btn` strony.
- Osobne pliki: `assets/checklist.css` i `assets/checklist.js` (z `?v=` jak reszta), ładowane w `index.html`. Bez zależności zewnętrznych. `home.js` bez zmian poza kluczami i18n.
- Druk: przycisk „Drukuj / Zapisz jako PDF” dodaje do `<body>` klasę na czas druku; `@media print` ukrywa wtedy wszystko poza sekcją checklisty i pokazuje stopkę druku z danymi kontaktowymi. Zwykły druk strony (Ctrl+P bez przycisku) działa jak dotąd.
- Treść podsumowania („Kopiuj”): źródło zmienione na `innova.pm/know-how/checklista-agent-ai/`.
- CTA w sekcji: `href="#kontakt"`, po kliknięciu wybiera w formularzu priorytet „Transformacja cyfrowa i AI”.

### 3. Know-how
- Kotwica sekcji Know-how zmienia się z `#wiedza` na `#know-how` (nawigacja desktop i mobile). Stara kotwica `#wiedza` zostaje jako pusty element wewnątrz sekcji, żeby dawne linki działały.
- Pod dwoma kaflami LinkedIn: poziomy pasek-zapowiedź „Interaktywna checklista: czy proces jest gotowy na agenta AI?” z przyciskiem do `#checklista-agent-ai` (ta sama karta). Pasek zamiast trzeciego kafla, żeby nie łamać siatki 2-kolumnowej.

### 4. Link do udostępniania
- Plik `know-how/checklista-agent-ai/index.html`:
  - natychmiastowe przekierowanie na `/#checklista-agent-ai` — `location.replace` w JS **z zachowaniem query string** (UTM: `/?utm_source=…#checklista-agent-ai`) oraz `<meta http-equiv="refresh">` i zwykły link jako zapas bez JS;
  - własne OG/Twitter: tytuł „Czy proces w Twojej firmie jest gotowy na agenta AI? | InnovaPM”, opis, `og:image` = `assets/innova-og.jpg` (dedykowana grafika — później);
  - `robots: noindex,follow`, `canonical` → `https://innova.pm/`; CSP jak na innych stronach; bez GA (zlicza strona główna po przekierowaniu).
- Plik `know-how/index.html`: przekierowanie na `/#know-how` (z query), żeby skrócony adres nie dawał 404.
- Strona główna przy wejściu z `#checklista-agent-ai` przewija do sekcji (natywnie; sprawdzić, czy `reveal.js` nie zostawia sekcji niewidocznej).

### 5. EN
- Sekcja zostaje po polsku. W trybie EN nad checklistą krótka notka „This tool is available in Polish.”; pasek-zapowiedź w Know-how dostaje klucze EN w `home.js`.

### 6. Analityka (GA4, tylko po zgodzie — przez `window.innovaTrack`)
- `checklist_start` (pierwsze zaznaczenie w sesji), `checklist_print`, `checklist_copy`, `checklist_reset`, `cta_click` z `cta_location: 'checklist'`. Parametry: `score`, `stop_missing` (liczba). Nazwa procesu **nie** jest wysyłana.

### 7. SEO i walidacja
- `sitemap.xml`: tylko aktualizacja `lastmod` strony głównej (pliki przekierowań są noindex — nie dodawać).
- `scripts/check-site.mjs` (i pokrewne): sprawdzenie istnienia sekcji `#checklista-agent-ai`, kotwic `#know-how` i `#wiedza`, plików przekierowań (cel, zachowanie query, noindex, canonical), braku kolizji klas (`ipm-ckl-` w checklist.css). Aktualizacja baseline `scripts/fixtures/refresh-baseline.json` przez `make-refresh-baseline.mjs`.
- `npm run check` przechodzi.

## Cele / nie-cele / anty-cele

- Cele: działający link, checklista w wyglądzie strony, logika bez zmian, CTA do kontaktu, pomiar.
- Nie-cele: wersja EN checklisty, dedykowana grafika OG, wysyłanie wyników mailem/do formularza, osobna podstrona.
- Anty-cele: zepsucie istniejących kotwic, nagłówka, przycisków lub druku strony głównej; wysyłanie nazwy procesu lub odpowiedzi poza przeglądarkę; spowolnienie strony (JS checklisty ładowany `defer`).

## Zostawione wykonawcy

Dokładne odcienie kolorów stanów, układ mobilny pasków i siatki punktów, treść notki EN i paska-zapowiedzi (do akceptacji właściciela przy przeglądzie), sposób odświeżenia baseline.

## Do odnotowania

- Polityka prywatności nie wspomina o `localStorage` dla checklisty (dane zostają w przeglądarce) — ewentualny dopisek osobno.

---

## Zmiana 2026-12-19 (po wdrożeniu wariantu A): osobna podstrona

Decyzja właściciela po obejrzeniu sekcji: checklista ma być **osobną podstroną** pod `https://innova.pm/know-how/checklista-agent-ai/` (wariant 2), bez pozycji w menu. Powody: strona główna wydłużyła się o ~3700 px (desktop) / ~6100 px (mobile), ładny adres w pasku, osobny wynik w Google.

Zastępuje punkty 1, 3 (częściowo), 4, 5 i 7 powyżej. Reszta (logika, wygląd `ipm-ckl-`, druk, kopiowanie, reset, zdarzenia GA4) bez zmian.

### Podstrona `know-how/checklista-agent-ai/index.html`
- Szablon jak `polityka-prywatnosci/index.html`: prosty nagłówek (logo → `/`, link „← Wróć do Know-how” → `/#know-how`), stopka `ipm-footer--doc`, baner cookies (obsługuje go `analytics.js`), inline Google tag + `analytics.js`, CSP jak na innych stronach.
- W `<main>` przeniesiona 1:1 obecna sekcja `#checklista-agent-ai`; tytuł sekcji staje się `<h1>` strony. Notka EN usunięta (strona tylko PL).
- SEO: `<title>` i OG jak obecnie w pliku przekierowania, `canonical` = `https://innova.pm/know-how/checklista-agent-ai/`, `robots: index,follow`, wpis w `sitemap.xml`.
- `checklist.css` / `checklist.js` ładowane tylko tu (ścieżki od `/assets/`).
- Analityka: `analytics.js` dostaje grupę treści `Know-how` dla ścieżek `/know-how/…` (dziś trafiłyby do „Pozostale”).

### Strona główna
- Sekcja checklisty, linki do `checklist.css`/`checklist.js` i klucz `ckl.en_note` usunięte; `check-refresh.mjs` wraca bez wycinania sekcji.
- Pasek-zapowiedź w Know-how prowadzi do `/know-how/checklista-agent-ai/` (ta sama karta). Kotwice `#know-how` / `#wiedza` bez zmian.

### CTA „Umów konsultację”
- Na podstronie: link `/?priorytet=ai#kontakt` z `data-cta-location="checklist"`. `home.js` przy wejściu z `priorytet=ai` wybiera w formularzu opcję `contact.ch2` („Transformacja cyfrowa i AI” / EN odpowiednik), tylko gdy pole jest puste.

### Przekierowania
- `/know-how/checklista-agent-ai/` przestaje być przekierowaniem (staje się stroną). `/know-how/` dalej przekierowuje na `/#know-how`.
- Stare linki `innova.pm/#checklista-agent-ai` (nikt ich jeszcze nie używa — brak wdrożenia) nie są obsługiwane.

### Testy
- `check-site.mjs`: nowa strona na listach stron z analityką, CSP i inline tagiem; `check-analytics.mjs` — grupa `Know-how`.
- `check-checklist.mjs`: asercje sekcji przeniesione z `index.html` na podstronę; strona główna nie zawiera sekcji ani assetów checklisty; pasek-zapowiedź linkuje do podstrony; `priorytet=ai` w `home.js`.
