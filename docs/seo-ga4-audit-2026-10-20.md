# Audyt SEO i Analiza Danych GA4 — InnovaPM (2026-10-20)

**Data audytu:** 20 października 2026 r.  
**Audytowany serwis:** `https://innova.pm/`  
**Zakres URL:** `/` (Strona główna - doradztwo), `/cross-media/` (Kampanie mediowe ZPR), `/cross-media/en/` (Wersja angielska), `/polityka-prywatnosci/`, `404.html`  
**Analityka:** Google Analytics 4 (Usługa `509107239`, Strumień `G-MVWSMYMWL1`)  
**Okres analizy danych GA4:** 22 września 2026 – 19 października 2026 (28 dni)

---

## 1. Podsumowanie wykonawcze (Executive Summary)

Wdrożenia wdrożone pod koniec września 2026 r. (m.in. inline tag GA4, rozbudowa danych strukturalnych Schema.org, statyczny fallback H1 w `noscript`, markowa strona 404 oraz rozdzielenie linii biznesowych) ustabilizowały podstawy techniczne serwisu. Wyeliminowano niepożądany ruch spamowy (poprzednio 61% wyświetleń z Egiptu — w badanym okresie 0%).

Jednocześnie audyt wykazał **4 kluczowe wyzwania**, wymagające pilnej interwencji:
1. **Prawie całkowita niewidoczność w Google (95% ruchu Direct):** Tylko 1 sesja z wyszukiwarki Google w ciągu 28 dni. Serwis nie generuje jeszcze organicznego ruchu na frazy doradcze ani mediowe.
2. **Całkowity brak atrybucji ruchu z LinkedIn:** Mimo publikacji postów i materiałów know-how na LinkedIn (np. prezentacja „Diagnostyka fazy zero”), GA4 zarejestrowało **0 wizyt** z `linkedin / organic_social`. Ruch z aplikacji mobilnych LinkedIn wpada w ciemny ruch `(direct) / (none)` z powodu braku parametrów UTM.
3. **Krytyczne błędy metadanych na `/cross-media/en/`:** Wersja angielska posiada polski opis w `<meta name="description">` i Open Graph ze zniekształconym wyrazem (*„Dobierz radio, websitee, social media...”*), błędny tag `og:locale` (`pl_PL` zamiast `en_US`), niewłaściwy `og:url` oraz niekompletny schemat JSON-LD (brak 2 pytań FAQ dodanych w wersji PL).
4. **Błąd w kodzie analityki gubiący kontekst CTA (`cta_location`):** Skrypt `conversion-ui.js` wstrzykuje bloki CTA poza sekcje (`afterend`), przez co `analytics.js` nie jest w stanie odczytać ID sekcji i każde kliknięcie w przycisk diagnozy raportuje jako generyczne `'site'` zamiast `'uslugi'`, `'wdrozenia'` czy `'faq'`.

---

## 2. Szczegółowa analiza danych GA4 (22.09.2026 – 19.10.2026)

### 2.1. Ogólne metryki ruchu
* **Aktywni użytkownicy:** 20 (w tym **19 nowych**, 1 powracający)
* **Sesje ogółem:** 25
* **Średni czas zaangażowania:** 21,4 sekundy
* **Liczba zarejestrowanych zdarzeń:** 108
* **Konwersje (`generate_lead`):** 0 zarejestrowanych konwersji w badanym okresie.

### 2.2. Podział wyświetleń wg stron (Pages & Screens)
| Tytuł strony / URL | Odsłony | Użytkownicy | Zdarzenia | Współczynnik odrzuceń | Uwagi |
|---|---|---|---|---|---|
| **Strona główna (stary tytuł)**: *InnovaPM \| Doradztwo strategiczne, technologia i wdrożenia AI dla MŚP* | 17 | 15 | 67 | 52,6% | Wizyty zarejestrowane do wdrożenia z 25 września |
| **Strona główna (nowy tytuł)**: *InnovaPM \| Doradztwo strategiczne, wdrażanie technologii i AI dla MŚP* | 13 | 8 | 29 | 44,4% | Wizyty po harmonizacji tytułu (od 25 września) |
| **Kampanie cross-media ZPR** (`/cross-media/`) | 2 | 2 | 10 | 33,3% | Bardzo niski ruch — linia mediowa niemal nieodwiedzana |
| **Błąd 404** (`Nie znaleziono strony (404) \| InnovaPM`) | 1 | 1 | 1 | 0,0% | Potwierdzenie poprawnego śledzenia strony 404 |
| **Wersja angielska doradztwa** (*Strategic consulting...*) | 0 | 1 | 1 | 0,0% | Użytkownik przełączył język (widoczna sesja bez standardowej odsłony) |

> **Wniosek:** Strona główna zebrała łącznie 30 odsłon od 23 unikalnych osób. Linia `/cross-media/` miała tylko 2 wizyty w ciągu miesiąca, co pokazuje, że cross-promocja w menu i stopce nie generuje wystarczającego transferu uwagi bez dedykowanych kampanii i linków zewnętrznych.

### 2.3. Źródła i kanały pozyskiwania (Acquisition)
* **`(direct) / (none)`:** 19 użytkowników (95,0%), 24 sesje (96,0%)
* **`google / organic`:** 1 użytkownik (5,0%), 1 sesja (4,0%)
* **Social / Referral / LinkedIn:** **0 sesji / 0 użytkowników**

> **Diagnoza problemu z LinkedIn:**
> Pomimo aktywności na profilu LinkedIn Krzysztofa Fiedorowicza i publikacji materiałów know-how (m.in. link do prezentacji „Diagnostyka fazy zero” wdrożony 13 października), w GA4 nie odnotowano ani jednej sesji ze źródła LinkedIn.  
> Wynika to z faktu, że:
> 1. Linki w postach i profilu publikowane są bez parametrów UTM.
> 2. Kliknięcia wewnątrz aplikacji mobilnej LinkedIn na iOS/Androidzie często gubią nagłówek `Referer`, co powoduje ich automatyczną klasyfikację jako Direct.
> 3. Konieczne jest bezwzględne stosowanie standardu UTM opisanego w `docs/analytics.md`.

### 2.4. Rozkład geograficzny użytkowników
* **Warszawa:** 8 użytkowników (40,0%) — kluczowy rynek docelowy B2B
* **Haarlem (Holandia):** 6 użytkowników (30,0%) — węzły sieciowe / VPN / podglądy
* **Pruszków:** 3 użytkowników (15,0%) — aglomeracja warszawska
* **Frankfurt am Main (Niemcy):** 1 użytkownik (5,0%)
* **Gdańsk:** 1 użytkownik (5,0%)

---

## 3. Audyt techniczny SEO (On-Page & Crawling)

### 3.1. Strona główna (`https://innova.pm/`)
* **Indeksowalność i tagi bazowe:**
  - `<meta name="robots" content="index,follow,max-image-preview:large" />` — stan wzorowy.
  - `<link rel="canonical" href="https://innova.pm/" />` — poprawny adres bez `www` z końcowym slashem.
* **Hierarchia nagłówków i Single-Page Application (SPA):**
  - Wykryto dokładnie jeden nagłówek `<h1>` w kodzie React oraz pełny odpowiednik w statycznym kontenerze `<noscript>` dla crawlerów, które nie renderują JavaScriptu:  
    `<h1>Doradztwo strategiczne, technologia i wdrożenia AI dla MŚP</h1>`.
* **Dane strukturalne Schema.org (JSON-LD):**
  - `@type: ProfessionalService`: Pełne dane adresowe (Skoroszewska 4/39, Warszawa), współrzędne geo, godziny otwarcia, cennik `PLN`, powiązanie z założycielem (Krzysztof Fiedorowicz) i profilem LinkedIn (`sameAs`).
  - `@type: FAQPage`: 9 wyczerpujących pytań i odpowiedzi pokrywających kluczowe obiekcje klientów MŚP (zakres, branże, success fee, interim management, PoC/MVP, RODO/bezpieczeństwo).
* **Wydajność i LCP (Core Web Vitals):**
  - Zastosowano `<link rel="preload" as="image" href="./assets/innova-hero.webp" fetchpriority="high" type="image/webp" />`.
  - Wszystkie grafiki w sekcji know-how i kafelków ofertowych posiadają format `.webp` i zoptymalizowane wymiary.

### 3.2. Podstrona `/cross-media/` (Język polski)
* **Tytuł:** `Kampanie cross-media ZPR — radio, digital i prasa | InnovaPM` (długość: 61 znaków — idealna).
* **Description:** Precyzyjne streszczenie oferty mediowej Grupy ZPR (Radio ESKA, Vox FM, portale, prasa).
* **Dane strukturalne:** `WebPage`, `Service` oraz `FAQPage` (8 pytań po rozbudowie z 5 października o synergie z programmatic).
* **Tagi międzynarodowe:** Poprawny zestaw hreflang (`pl`, `en`, `x-default`).

### 3.3. Podstrona `/cross-media/en/` — KRYTYCZNE BŁĘDY DO POPRAWY
W pliku `cross-media/en/index.html` zidentyfikowano błędy wdrożeniowe:
1. **Polski opis z błędem w tagach meta:**
   ```html
   <!-- Obecny stan (błędny): -->
   <meta name="description" content="Dobierz radio, websitee, social media, prasę i projekty specjalne ZPR do celu swojej kampanii. InnovaPM — doradztwo i kontakt, lokalnie i w całej Polsce.">
   <meta property="og:description" content="Radio, websitee, social media, prasa i projekty specjalne ZPR. Dobierz kanały do celu, odbiorców i budżetu.">
   ```
   *Wymagana zmiana:* Angielski opis bez polskiego tekstu i bez literówki `"websitee"`.
2. **Błędne locale Open Graph:**
   `<meta property="og:locale" content="pl_PL">` — powinno być `en_US`.
3. **Błędny canonical Open Graph:**
   `<meta property="og:url" content="https://innova.pm/cross-media/">` — powinno wskazywać na `https://innova.pm/cross-media/en/`.
4. **Niekompletny schemat FAQPage:**
   Wersja angielska zawiera tylko 6 pytań Schema.org. Brakuje przetłumaczonych pytań 7 i 8 dotyczących połączenia radia z programmatic oraz definicji kampanii cross-media.

### 3.4. Pliki indeksacji (`sitemap.xml` i `robots.txt`)
* **`sitemap.xml`:**
  - Wszystkie wpisy posiadają datę `<lastmod>2026-09-25</lastmod>` (a polityka prywatności `2026-09-04`).
  - Od tego czasu wdrożono:
    * 2026-10-05: Rozbudowę FAQ cross-media o programmatic i synergie.
    * 2026-10-13: Nowy post w sekcji know-how (Diagnostyka fazy zero) oraz nową dedykowaną grafikę `.webp`.
  - Wymagana jest aktualizacja dat `lastmod` w sitemapie do daty `2026-10-20`.
* **`robots.txt`:**
  - Plik poprawny, zezwala na indeksowanie i linkuje sitemapę (`Allow: /`, `Sitemap: https://innova.pm/sitemap.xml`).

---

## 4. Audyt kodu analityki i architektury zdarzeń (GA4)

### 4.1. Błąd atrybucji `cta_location` w `conversion-ui.js` i `analytics.js`
* **Mechanizm błędu:**
  W `assets/conversion-ui.js` powtarzalne bloki wezwania do działania (diagnozy) są wstawiane za sekcjami:
  ```javascript
  section.insertAdjacentElement('afterend', createBlock(config));
  ```
  Z kolei w `assets/analytics.js` (linia 137) odczyt kontekstu kliknięcia wygląda tak:
  ```javascript
  var section = link.closest('section');
  var context = section && section.id ? section.id : 'site';
  ```
  Ponieważ blok CTA jest elementem `<aside class="conversion-cta">` wstawionym **za sekcją**, `link.closest('section')` zwraca `null`.
* **Skutek biznesowy:**
  Wszystkie kliknięcia w przyciski CTA po sekcjach „Usługi”, „Wdrożenia” oraz „FAQ” raportowane są w GA4 jako `cta_location = 'site'`. Nie ma możliwości ustalenia, która sekcja na stronie najskuteczniej przekonuje klientów do rezerwacji terminu diagnozy.
* **Rozwiązanie:**
  Przypisanie atrybutu `data-cta-location="uslugi"` (odpowiednio: `wdrozenia`, `faq`) bezpośrednio do generowanego linku lub kontenera `aside` i odczytanie go priorytetowo w `analytics.js`.

### 4.2. Śledzenie przejść pomiędzy liniami biznesowymi
Przejścia ze strony głównej do `/cross-media/` (link w nawigacji desktopowej `business-header-link`, menu mobilnym oraz w module stopki `media-business-entry`) nie generują zdarzenia analitycznego w `analytics.js`.
* **Rekomendacja:**
  Dodanie zdarzenia `innovaTrack('cross_sell_click', { destination: 'cross_media', link_location: ... })` lub uwzględnienie tych linków w `cta_click`.

---

## 5. Priorytetyzowany Plan Działań (Action Plan)

### Priorytet 1: Natychmiastowe poprawki w kodzie witryny (Quick Wins)
1. **Naprawa metadanych na `/cross-media/en/`:**
   - Poprawienie angielskiego meta description i og:description.
   - Zmiana `og:locale` na `en_US` oraz `og:url` na wersję `/en/`.
   - Rozbudowa JSON-LD FAQPage do 8 pytań w języku angielskim.
2. **Naprawa parametru `cta_location`:**
   - Zapewnienie, że kliknięcie w przycisk diagnozy w sekcji Usługi, Wdrożenia lub FAQ przekazuje właściwą wartość do GA4.
3. **Śledzenie przejść do Cross-media:**
   - Dodanie nasłuchiwania na linki cross-media w `analytics.js`.
4. **Aktualizacja `sitemap.xml`:**
   - Podniesienie `<lastmod>` dla zmienionych stron do `2026-10-20`.

### Priorytet 2: Działania marketingowe i pozyskiwanie ruchu (Ruch & Konwersja)
1. **Wdrożenie tagowania UTM na LinkedIn:**
   Każdy link publikowany w postach, komentarzach i w profilu Krzysztofa Fiedorowicza musi zawierać parametry UTM, np.:
   `https://innova.pm/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2026-10_diagnostyka_fazy_zero&utm_content=post`
2. **Dedykowana kampania / linkowanie dla `/cross-media/`:**
   Tylko 2 odsłony w miesiącu oznaczają, że bez odrębnej komunikacji (np. posty na LinkedIn dedykowane kampaniom radiowo-cyfrowym Grupy ZPR Media) ta linia biznesowa pozostanie martwa analitycznie.

### Priorytet 3: Weryfikacja w Google Search Console i panelu GA4
1. **Weryfikacja indeksacji `/cross-media/` w Google Search Console:**
   Sprawdzenie, czy Google zmienił status z *„Crawled – currently not indexed”* na zindeksowany. Jeśli nie — zgłoszenie ponownego sprawdzenia po aktualizacji sitemapy.
2. **Kluczowe zdarzenia w GA4:**
   Upewnienie się w panelu *Administracja -> Wyświetlanie danych -> Zdarzenia*, że `generate_lead` jest jedynym włączonym kluczowym zdarzeniem (a `purchase` jest wyłączone).
