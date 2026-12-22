# Checklista AI: SEO/GEO etap 1, plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Treść checklisty jest w statycznym HTML, strona objaśnia wynik i ma poprawne metadane, dane strukturalne oraz własną grafikę OG.

**Architecture:** 16 kryteriów trafia do HTML, a `assets/checklist.js` tylko podpina zachowanie do gotowych elementów. `PILLARS` zostaje źródłem dla logiki, test pilnuje zgodności obu miejsc. Objaśnienia to osobna sekcja pod narzędziem, ukryta w wydruku.

**Tech Stack:** statyczny HTML, CSS, vanilla JS (ES5), testy Node (`npm run check`), GitHub Pages.

**Spec:** `_wyniki/2026-12-22_plan-seo-geo-checklista-i-strona-glowna.md`, etap 1.

## Global Constraints

- Gałąź `feature/checklista-seo-etap1`. **Żadnych `git commit`, `git push`, `git stash`, `git checkout` plików.** Commit robi właściciel po podglądzie.
- Bez nowych zależności. Bez zmian w `_kontekst/`, `index.html`, `assets/site.css`, `assets/analytics.js`, `assets/home.js`.
- Teksty z planu wstawiać dosłownie, z polskimi znakami. Nie dopisywać faktów, liczb ani opinii.
- H1, wygląd narzędzia, klucz localStorage, zdarzenia GA4 i treść kryteriów bez zmian. Nazwa procesu nigdy nie trafia do analityki.
- Nowe klasy i zmienne CSS mają prefiks `ipm-ckl-`. Kolory tylko z istniejących zmiennych. Bez `outline: none`, bez `<h4>`, bez `<section>` wewnątrz `#checklista-agent-ai`.
- Wersja zasobów `checklist.css` i `checklist.js` na podstronie: `?v=20261222`. Pozostałe zasoby zostają przy `?v=20261219`.

## Review Focus

1. Powracający użytkownik z zapisanym stanem: zaznaczenia, liczniki i klasy muszą się odtworzyć na statycznych elementach.
2. „Wyczyść zaznaczenia”: odznacza pola i klasy, nie usuwa ani nie dubluje elementów, a kolejne kliknięcia nadal działają.
3. Przeglądarka sama przywraca stan pól po odświeżeniu: wygrywa stan z localStorage.
4. Wyłączony JavaScript: wszystkie kryteria i objaśnienia są czytelne.
5. Wydruk: zawiera tylko checklistę, bez nowej sekcji.

---

### Task 1: Statyczne kryteria i podpinanie zachowania

**Files:**
- Modify: `know-how/checklista-agent-ai/index.html` (wnętrze `#ipm-ckl-pillars`, wersje zasobów)
- Modify: `assets/checklist.js` (`renderPillars`, `formatDate`, reset)
- Test: `scripts/check-checklist.mjs`

**Interfaces:**
- Produces: `bindPillars(): void` (jednorazowo podpina `change`) i `syncPillars(): void` (ustawia `checked` i klasy według `state.checkedIds`). `renderPillars` znika. API `InnovaChecklistCore` bez zmian.

Struktura statyczna ma być identyczna z tą, którą dziś tworzy `renderPillars()`:

```html
<div class="ipm-ckl-pillar" data-pillar-id="p1">
  <div class="ipm-ckl-pillar__header">
    <h2 class="ipm-ckl-pillar__title">…</h2>
    <span class="ipm-ckl-pillar__count" id="ipm-ckl-count-p1">0 / 4</span>
  </div>
  <ul class="ipm-ckl-items">
    <li class="ipm-ckl-item" data-item-id="1">
      <label class="ipm-ckl-item__label" for="ipm-ckl-cb-1">
        <input type="checkbox" class="ipm-ckl-checkbox" id="ipm-ckl-cb-1" data-id="1" autocomplete="off" />
        <span class="ipm-ckl-item__body">
          <span class="ipm-ckl-item__head"><span class="ipm-ckl-item__title">1. …</span></span>
          <span class="ipm-ckl-item__desc">…</span>
        </span>
      </label>
    </li>
```

Punkty 6, 9 i 12 mają na `<li>` dodatkowo klasę `is-blocker-unchecked`, a w `__head` po tytule `<span class="ipm-ckl-blocker-tag">Warunek STOP</span>`.

- [ ] **Step 1: Testy (najpierw czerwone).** W `check-checklist.mjs`:
  - Zgodność: dla każdego filaru i kryterium z `C.PILLARS` HTML zawiera tytuł filaru, `id`, `for`, `"<id>. <title>"` i `desc` w elemencie o właściwym `data-item-id`; liczba `data-item-id` = 16; liczba „Warunek STOP” w znacznikach `ipm-ckl-blocker-tag` = 3, dokładnie przy 6, 9, 12.
  - `checklist.js` nie zawiera `createElement('input')`, `createElement('h2')` ani `renderPillars`; zawiera `bindPillars` i `syncPillars`. Usunąć starą asercję wymagającą `createElement('h2')`.
  - Wersje `checklist.css` i `checklist.js`: `?v=20261222`.
  - `formatDate` z datą z innego dnia niż dzisiejszy: `eq(C.formatDate(new Date(2026, 0, 5)), '05.01.2026', …)` obok istniejącej asercji.
- [ ] **Step 2:** `node scripts/check-checklist.mjs`. Oczekiwane: FAIL.
- [ ] **Step 3:** Poprawić `formatDate`: dziś `date instanceof Date` zawodzi dla obiektu z innego kontekstu JS i funkcja po cichu zwraca bieżącą datę. Rozpoznawać datę przez `Object.prototype.toString.call(date) === '[object Date]'`; brak argumentu nadal daje dziś.
- [ ] **Step 4:** Wygenerować znaczniki z `PILLARS` jednorazowym skryptem w katalogu tymczasowym (nie w repo), z ucieczką `&`, `<`, `>`, i wstawić do `#ipm-ckl-pillars`.
- [ ] **Step 5:** Zastąpić `renderPillars` przez `bindPillars` i `syncPillars`. Start: `bindPillars(); syncPillars(); updateSummary();`. Reset: `syncPillars(); updateSummary();`. Dodać `syncPillars()` na `pageshow`, gdy `event.persisted`.
- [ ] **Step 6:** `npm run check`. Oczekiwane: 6 skryptów PASS. `git diff --check` bez uwag.

### Task 2: Objaśnienia, metadane, JSON-LD, grafika OG

**Files:**
- Modify: `know-how/checklista-agent-ai/index.html`, `assets/checklist.css`, `assets/checklist.js`, `sitemap.xml`, `scripts/check-site.mjs` (lista `required`)
- Create: `assets/og-checklista-agent-ai.jpg` (1200 × 630, do 200 KB)
- Test: `scripts/check-checklist.mjs`

**Interfaces:**
- Consumes: statyczny HTML z Task 1.
- Produces: `<section id="jak-czytac-wynik" class="ipm-section ipm-section--light ipm-ckl-guide" aria-labelledby="ipm-ckl-guide-title">` bezpośrednio po `<!-- /checklista-agent-ai -->`, wewnątrz `<main>`.

**Metadane**
- `<title>`, `og:title`, `twitter:title`: `Checklista: czy firma jest gotowa na agenta AI? 16 kryteriów | InnovaPM`
- Trzy opisy: `Bezpłatna checklista: 16 kryteriów i 3 warunki STOP. Sprawdź w 10 minut, czy proces w firmie jest gotowy na pilotaż agenta AI. Bez rejestracji.`
- `robots`: `index,follow,max-image-preview:large`
- `og:image`, `twitter:image`: `https://innova.pm/assets/og-checklista-agent-ai.jpg`; `og:image:alt`: `Checklista InnovaPM: czy proces w Twojej firmie jest gotowy na agenta AI? 16 kryteriów, 3 warunki STOP`
- `sitemap.xml`: `lastmod` tej strony `2026-12-22`

**JSON-LD** (jeden blok `@graph` w `<head>`):
- `WebPage` `@id …/#webpage`: `url`, `name` = title, `description`, `inLanguage` `pl`, `isPartOf` `https://innova.pm/#website`, `breadcrumb`, `mainEntity` (aplikacja), `author` (osoba), `publisher` `https://innova.pm/#organization`, `datePublished` `2026-12-19`, `dateModified` `2026-12-22`, `primaryImageOfPage`
- `WebApplication` `@id …/#checklista`: `name` `Checklista gotowości procesu na agenta AI`, `url`, `applicationCategory` `BusinessApplication`, `operatingSystem` `Web`, `inLanguage` `pl`, `isAccessibleForFree` `true`, `offers` (`Offer`, `price` `"0"`, `priceCurrency` `PLN`), `creator` (osoba), `publisher`
- `BreadcrumbList` `@id …/#breadcrumb`: `InnovaPM` → `https://innova.pm/`; `Checklista gotowości na agenta AI` → adres strony
- `Person` `@id https://innova.pm/#krzysztof-fiedorowicz`: `name`, `url` `https://innova.pm/#o-mnie`
- `Organization` `@id https://innova.pm/#organization`: `name` `InnovaPM`, `url`
- Bez ocen, recenzji i `FAQPage`.

**Treść sekcji (dosłownie)**

> **H2 `#ipm-ckl-guide-title`: Jak czytać wynik checklisty**
>
> Checklista ocenia jeden konkretny proces, a nie całą firmę. Jest dla właścicieli, zarządów i liderów operacyjnych, którzy rozważają pilotaż agenta AI i chcą najpierw sprawdzić, czy proces, dane i odpowiedzialność są gotowe.
>
> Agent AI to oprogramowanie, które nie tylko odpowiada na pytania, ale samo wykonuje kolejne kroki zadania: odczytuje dane, korzysta z systemów firmy i przekazuje sprawę dalej w ustalonych granicach.

Tabela (`<caption>`: `Progi wyniku i następny krok`; nagłówki kolumn `scope="col"`, pierwsza kolumna `scope="row"`):

| Wynik | Status | Co to znaczy | Następny krok |
|---|---|---|---|
| 1–7 punktów | STOP | Brakuje podstaw po stronie procesu, danych lub odpowiedzialności. | Uporządkuj przebieg procesu, źródło danych i role, zanim wybierzesz narzędzie. |
| 8–15 punktów bez kompletu warunków STOP | STOP | Co najmniej jeden warunek krytyczny nie jest spełniony. Suma punktów tego nie zmienia. | Domknij punkt 6, 9 lub 12 i oceń proces ponownie. |
| 8–13 punktów z kompletem warunków STOP | WARUNKOWO | Fundamenty są, ale zostały luki, które mogą podnieść koszt pilotażu. | Uzupełnij braki, zwłaszcza opiekuna agenta (7), stan wyjściowy KPI (14) i eskalacje (15). |
| 14–16 punktów z kompletem warunków STOP | GO | Proces jest gotowy na kontrolowany pilotaż. | Uruchom ograniczony pilotaż na 4–8 tygodni z ustalonym progiem decyzji. |

> **H2: Dlaczego trzy warunki blokują start**
>
> **H3: Punkt 6: właściciel biznesowy.** Gdy agent popełni błąd, ktoś musi zdecydować, czy poprawić wytyczne, ograniczyć zakres czy go zatrzymać. Bez osoby rozliczanej z wyniku ta decyzja krąży między IT, wykonawcą i działem, a błąd się powtarza.
>
> **H3: Punkt 9: jedno źródło prawdy.** Agent opiera się na tym, do czego ma dostęp. Jeśli cena w CRM różni się od cennika na dysku, może podać klientowi nieaktualną i nie zasygnalizować sprzeczności.
>
> **H3: Punkt 12: NDA, RODO i niezależność od dostawcy.** Zasady pracy na danych trzeba ustalić przed testami, bo już wtedy do narzędzia mogą trafić prawdziwe dane klientów. Warto też od początku wiedzieć, jak zmienić model lub dostawcę bez budowania procesu od nowa. Przy ocenie gotowych narzędzi pomoże [checklista RODO dla MŚP wdrażających AI (UODO, plik DOCX)](https://uodo.gov.pl/pl/file/7876).
>
> **H2: Przykład: pierwsza linia obsługi zgłoszeń serwisowych**
>
> *(klasa `ipm-ckl-guide__note`)* Przykład hipotetyczny. Pokazuje sposób oceny i nie opisuje konkretnego klienta.
>
> Firma serwisowa chce, żeby agent klasyfikował zgłoszenia i przygotowywał szkice odpowiedzi. Zespół zaznacza 12 z 16 punktów. Brakuje opiekuna agenta (7), jednego źródła prawdy (9), stanu wyjściowego KPI (14) i kontroli eskalacji (15).
>
> Wynik 12 z 16 wygląda dobrze, ale status to STOP. Instrukcje serwisowe krążą w trzech wersjach i nikt nie wskazał obowiązującej, więc punkt 9 blokuje start.
>
> Po wyznaczeniu jednej bazy instrukcji firma ma 13 punktów i status WARUNKOWO. Gdy wskaże jeszcze opiekuna agenta, zmierzy obecny czas odpowiedzi i ustali cel pilotażu, ma 15 punktów i status GO. Ostatni punkt, kontrolę eskalacji, planuje przed startem pilotażu.
>
> Zobacz też opis wdrożenia: [automatyzacja pierwszej linii obsługi technicznej](/#wdrozenia).
>
> **H2: Co zrobić po ocenie**
>
> 1. Zapisz wynik jako PDF i omów go z osobą, która odpowiada za proces.
> 2. Każdemu brakującemu punktowi przypisz właściciela i termin. Zacznij od warunków STOP.
> 3. Oceń proces ponownie, zanim podpiszesz umowę z wykonawcą.
>
> Jeśli brakuje wielu punktów, zacznij od [przeglądu procesów i danych](/#uslugi) albo [umów bezpłatną konsultację](/?priorytet=ai#kontakt). O pierwszych krokach z AI w małej i średniej firmie pisze też [PARP](https://www.parp.gov.pl/component/content/article/90973:sztuczna-inteligencja-w-msp-od-czego-zaczac-aby-nie-popelnic-kosztownych-bledow).
>
> *(klasa `ipm-ckl-guide__author`)* Autor: [Krzysztof Fiedorowicz](/#o-mnie), założyciel InnovaPM, ponad 20 lat doświadczenia w projektach strategicznych, PMO i wdrożeniach technologii. Aktualizacja: `<time datetime="2026-12-22">22 grudnia 2026</time>`.

**Linki.** Zewnętrzne: `target="_blank" rel="noreferrer"`. Link do konsultacji: `data-cta-location="checklist_guide"` (śledzi go `analytics.js`). Linki `/#wdrozenia`, `/#uslugi`, `/#o-mnie` mają `data-ckl-link="home_wdrozenia"`, `home_uslugi`, `home_o_mnie`; `checklist.js` wysyła dla nich `innovaTrack('cta_click', { cta_target: <wartość>, cta_location: 'checklist_guide' })`, tylko gdy funkcja istnieje.

**Wygląd.** Kolumna tekstu do ok. 820px, tabela do pełnej szerokości kontenera. Wielkości tekstu i linie jak w istniejących blokach checklisty. Na ekranach do 640px każdy wiersz tabeli staje się blokiem z etykietami kolumn, bez przewijania strony w bok. Status STOP / WARUNKOWO / GO używa istniejącej klasy `ipm-ckl-pill` z `is-stop` / `is-warn` / `is-go` (zmienne kolorów muszą działać także w nowej sekcji). Linki podkreślone. W druku z `body.ipm-ckl-printing` cała sekcja ma `display: none !important`.

**Grafika OG.** Zrzut Chrome z tymczasowego HTML (poza repo): tło `#0c2340`, logo `assets/innova-logo-cropped.png` na jasnym polu, Manrope, tekst `Czy proces w Twojej firmie jest gotowy na agenta AI?`, pod nim `16 kryteriów · 3 warunki STOP · wynik w 10 minut`, na dole `innova.pm`. Tekst czytelny w miniaturze o szerokości 400px, margines co najmniej 60px.

- [ ] **Step 1: Testy (najpierw czerwone).** Metadane o dokładnych wartościach; JSON-LD parsuje się i ma podane typy, `@id`, daty i cenę, a `name` strony równa się `<title>`; brak `FAQPage`, `aggregateRating`, `review`; sekcja jest w `<main>` po znaczniku końca checklisty; każdy H2, H3 i akapit planu obecny; plik OG istnieje i ma 1200 × 630 (odczyt nagłówka JPEG); reguła druku; `data-ckl-link` obsłużone.
  Przykład z treści zgodny z logiką:

  ```js
  const ex = allIds.filter((id) => ![7, 9, 14, 15].includes(id));
  eq(C.evaluate(ex).score, 12); eq(C.evaluate(ex).tone, 'stop');
  eq(C.evaluate([...ex, 9]).score, 13); eq(C.evaluate([...ex, 9]).tone, 'warn');
  eq(C.evaluate([...ex, 9, 7, 14]).score, 15); eq(C.evaluate([...ex, 9, 7, 14]).tone, 'go');
  ```

- [ ] **Step 2:** `node scripts/check-checklist.mjs`. Oczekiwane: FAIL.
- [ ] **Step 3:** Wdrożyć HTML, CSS, JS, grafikę, sitemap. Zaktualizować stare asercje `og:title`, `og:image`, `robots`.
- [ ] **Step 4:** `npm run check`. Oczekiwane: 6 skryptów PASS. `git diff --check` bez uwag.

### Task 3: Kontrola jakości (orkiestrator)

- [ ] Niezależny przegląd całego diffa przez nowego subagenta Sonnet 5.6.
- [ ] Chrome lokalnie: 1440 i 390px, zapisany stan, reset, STOP / WARUNKOWO / GO, wydruk, wersja bez JS, brak przewijania w bok, brak błędów w konsoli.
- [ ] `curl` lokalnej strony zwraca 16 kryteriów. Lighthouse przed i po.
- [ ] Podgląd dla właściciela, potem pytanie o commit i push.
